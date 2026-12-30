'use strict';

/**
 * Parseur et validateur de fichiers vCard (.vcf) vers le modèle de fiche prospect du projet.
 * Gère les versions 2.1, 3.0 et 4.0, le dépliage des lignes (RFC 6350), le décodage
 * QUOTED-PRINTABLE, ainsi que l'extraction prioritaire des coordonnées professionnelles.
 */

const { DOMAINES_OFFICIELS } = require('../models/Database');
const { normalizePhone } = require('./normalizer');
const { isValidEmail, isValidPhone, validateRemarques } = require('./validator');

/**
 * Décode une chaîne encodée en Quoted-Printable (ex. "=C3=A9" -> "é") en UTF-8.
 *
 * @param {string} str - Chaîne brute encodée
 * @returns {string} Chaîne décodée en UTF-8
 */
function decodeQuotedPrintable(str) {
  const bytes = [];
  for (let i = 0; i < str.length; i++) {
    if (str[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(str.slice(i + 1, i + 3))) {
      bytes.push(parseInt(str.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      const buf = Buffer.from(str[i], 'utf8');
      for (const b of buf) bytes.push(b);
    }
  }
  return Buffer.from(bytes).toString('utf8');
}

/**
 * Déséchappe les caractères spéciaux vCard (\n, \,, \;, \\).
 *
 * @param {string} str
 * @returns {string}
 */
function unescapeVcardText(str) {
  return String(str).replace(/\\([nN,;\\])/g, (_, c) => (c.toLowerCase() === 'n' ? '\n' : c));
}

/**
 * Décode les séquences d'échappement RFC 6868 dans les paramètres vCard (^n, ^', ^^).
 *
 * @param {string} str
 * @returns {string}
 */
function decodeParamValue(str) {
  return String(str)
    .replace(/\^n/g, '\n')
    .replace(/\^'/g, '"')
    .replace(/\^\^/g, '^');
}

/**
 * Déplie les lignes continuées sur la ligne suivante (commençant par un espace ou une tabulation,
 * ou coupées par un '=' final en Quoted-Printable) tout en conservant le numéro de ligne d'origine.
 *
 * @param {string} rawContent - Contenu brut du fichier .vcf
 * @returns {Array<{ lineNum: number, text: string, isQp: boolean }>}
 */
function unfoldLines(rawContent) {
  // On retire aussi le BOM que certains téléphones ajoutent au début du fichier
  const rawLines = String(rawContent).replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n');
  const unfolded = [];

  for (let i = 0; i < rawLines.length; i++) {
    const lineNum = i + 1;
    const line = rawLines[i];

    if (unfolded.length > 0) {
      const prev = unfolded[unfolded.length - 1];
      // Continuation standard RFC (espace ou tabulation en début de ligne)
      if (line.startsWith(' ') || line.startsWith('\t')) {
        prev.text += line.slice(1);
        continue;
      }
      // Continuation d'une ligne Quoted-Printable terminée par un '=' doux
      if (prev.isQp && prev.text.endsWith('=')) {
        prev.text = prev.text.slice(0, -1) + line;
        continue;
      }
    }

    const isQp = /QUOTED-PRINTABLE/i.test(line.split(':')[0]);
    unfolded.push({ lineNum, text: line, isQp });
  }

  return unfolded;
}

/**
 * Découpe une chaîne selon un délimiteur (';' ou ',') en ignorant les occurrences échappées par '\'.
 *
 * @param {string} str
 * @param {string} delimiter
 * @returns {string[]}
 */
function splitUnescaped(str, delimiter) {
  const parts = [];
  let current = '';
  let escaped = false;

  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (escaped) {
      current += '\\' + ch;
      escaped = false;
      continue;
    }
    if (ch === '\\') {
      escaped = true;
      continue;
    }
    if (ch === delimiter) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts;
}

/**
 * Retourne la date du jour au format court "JJ/MM/AA" pour horodater les notes importées sans date.
 *
 * @param {Date} now
 * @returns {string}
 */
function formatTodayShort(now) {
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

/**
 * Transforme une NOTE en remarques "JJ/MM/AA - texte", une par ligne de la note.
 * Une ligne sans date reçoit la date du jour.
 *
 * @param {string} note
 * @param {string} today - Date du jour au format JJ/MM/AA
 * @returns {string[]}
 */
function formatNote(note, today) {
  const lignes = note.replace(/;/g, ',').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lignes.map((ligne) => {
    const m = /^(\d{2}\/\d{2}\/\d{2})\s*([:-])\s*(.+)$/.exec(ligne);
    return m ? `${m[1]} ${m[2]} ${m[3]}` : `${today} - ${ligne}`;
  });
}

/**
 * Position du ":" qui sépare la propriété de sa valeur (on ignore ceux entre guillemets).
 */
function findColon(text) {
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '"') inQuotes = !inQuotes;
    if (text[i] === ':' && !inQuotes) return i;
  }
  return -1;
}

/**
 * Analyse le contenu d'un fichier .vcf (pouvant contenir une ou plusieurs vCards)
 * et retourne les fiches extraites ainsi que les éventuelles erreurs de format.
 *
 * @param {string} content - Contenu brut du fichier .vcf
 * @param {Date} [now=new Date()] - Date utilisée pour les notes sans date
 * @returns {{
 *   valid: boolean,
 *   errors: Array<{ line: number, reason: string }>,
 *   structureErrors: Array<{ line: number, reason: string }>, // erreurs qui bloquent tout le fichier
 *   cards: Array<{ fiche: Object, fn: string, categories: string[], errors: Array<{ line: number, reason: string }> }>
 * }}
 */
function parseVcard(content, now = new Date()) {
  const errors = [];
  const valueErrors = []; // erreurs qui ne concernent qu'un contact
  const cards = [];

  if (!content || String(content).trim() === '') {
    const vide = [{ line: 1, reason: 'contenu vide' }];
    return { valid: false, errors: vide, structureErrors: vide, cards };
  }

  // Une valeur invalide ne concerne qu'un contact, pas la structure du fichier
  const addValueError = (line, reason) => {
    const err = { line, reason };
    errors.push(err);
    valueErrors.push(err);
    return err;
  };

  const lines = unfoldLines(content);
  let currentCard = null;
  let hasVersion = false;

  for (const { lineNum, text } of lines) {
    if (text.trim() === '') continue;

    const upper = text.trim().toUpperCase();

    // 1. Ouverture d'un bloc BEGIN:VCARD
    if (upper === 'BEGIN:VCARD') {
      if (currentCard !== null) {
        errors.push({ line: lineNum, reason: 'END:VCARD manquant' });
      }
      currentCard = {
        startLine: lineNum,
        fn: '',
        n: null,
        org: '',
        title: '',
        emails: [],
        tels: [],
        notes: [],
        categories: [],
        cardErrors: []
      };
      hasVersion = false;
      continue;
    }

    // 2. Clôture d'un bloc END:VCARD et construction de la fiche prospect
    if (upper === 'END:VCARD') {
      if (currentCard === null) {
        errors.push({ line: lineNum, reason: `ligne non reconnue : "${text}"` });
        continue;
      }
      if (!hasVersion) {
        errors.push({ line: currentCard.startLine, reason: 'champ VERSION manquant' });
      }
      if (!currentCard.fn) {
        currentCard.cardErrors.push(addValueError(lineNum, 'champ FN manquant'));
      }
      if (!currentCard.n) {
        currentCard.cardErrors.push(addValueError(lineNum, 'champ N manquant'));
      }

      const fiche = buildFicheFromCard(currentCard);
      cards.push({
        fiche,
        fn: currentCard.fn,
        categories: currentCard.categories,
        errors: currentCard.cardErrors
      });
      currentCard = null;
      continue;
    }

    if (currentCard === null) {
      errors.push({ line: lineNum, reason: `ligne non reconnue : "${text}"` });
      continue;
    }

    // 3. Analyse d'une propriété "PROPRIETE;PARAM1=VAL1:valeur"
    const colonIdx = findColon(text);
    if (colonIdx === -1) {
      errors.push({ line: lineNum, reason: `ligne non reconnue : "${text}"` });
      continue;
    }

    const propPart = text.slice(0, colonIdx);
    let rawValue = text.slice(colonIdx + 1);

    // Retire un éventuel préfixe de groupe Apple/iOS (ex. "item1.TEL" -> "TEL")
    const propSegments = propPart.split(';');
    let propName = propSegments[0].toUpperCase();
    if (propName.includes('.')) {
      propName = propName.split('.').pop();
    }

    // Extraction des paramètres TYPE (WORK, CELL, HOME...) et ENCODING
    const types = [];
    let isQp = false;
    for (let p = 1; p < propSegments.length; p++) {
      const param = decodeParamValue(propSegments[p].trim());
      const eqIdx = param.indexOf('=');
      if (eqIdx !== -1) {
        const pName = param.slice(0, eqIdx).toUpperCase();
        const pVal = param.slice(eqIdx + 1).replace(/^"|"$/g, '');
        if (pName === 'TYPE') {
          pVal.split(',').forEach((t) => types.push(t.trim().toUpperCase()));
        } else if (pName === 'ENCODING' && pVal.toUpperCase() === 'QUOTED-PRINTABLE') {
          isQp = true;
        }
      } else {
        const upParam = param.toUpperCase();
        if (upParam === 'QUOTED-PRINTABLE') {
          isQp = true;
        } else {
          types.push(upParam);
        }
      }
    }

    if (isQp) {
      // =3B est un ';' qui fait partie du texte : on l'échappe pour ne pas couper la valeur dessus
      rawValue = decodeQuotedPrintable(rawValue.replace(/=3B/gi, '\\;'));
    }

    // 4. Traitement des propriétés vCard reconnues
    if (propName === 'VERSION') {
      const v = rawValue.trim();
      if (!['2.1', '3.0', '4.0'].includes(v)) {
        errors.push({ line: lineNum, reason: `version vCard "${v}" non supportée` });
      }
      hasVersion = true;
    } else if (propName === 'FN') {
      currentCard.fn = unescapeVcardText(rawValue).trim();
    } else if (propName === 'N') {
      // Structure N : Nom;Prénom;AutresPrénoms;Préfixe;Suffixe
      const parts = splitUnescaped(rawValue, ';').map((s) => unescapeVcardText(s).trim());
      currentCard.n = {
        nom: parts[0] || '',
        prenom: parts[1] || ''
      };
    } else if (propName === 'ORG') {
      // Structure ORG : Entreprise;Service;Sous-service -> on retient l'entreprise principale
      const orgParts = splitUnescaped(rawValue, ';').map((s) => unescapeVcardText(s).trim());
      currentCard.org = orgParts.find(Boolean) || '';
    } else if (propName === 'TITLE') {
      currentCard.title = unescapeVcardText(rawValue).trim();
    } else if (propName === 'EMAIL') {
      const emailVal = unescapeVcardText(rawValue).trim();
      if (emailVal) {
        const error = isValidEmail(emailVal)
          ? null
          : addValueError(lineNum, `EMAIL "${emailVal}" invalide (adresse email attendue)`);
        currentCard.emails.push({ value: emailVal, types, error });
      }
    } else if (propName === 'TEL') {
      const telVal = unescapeVcardText(rawValue).trim();
      if (telVal) {
        const error = isValidPhone(telVal)
          ? null
          : addValueError(lineNum, `TEL "${telVal}" invalide (10 chiffres ou format international attendu)`);
        currentCard.tels.push({ value: normalizePhone(telVal), types, error });
      }
    } else if (propName === 'NOTE') {
      for (const remarque of formatNote(unescapeVcardText(rawValue), formatTodayShort(now))) {
        for (const reason of validateRemarques(remarque)) {
          currentCard.cardErrors.push(addValueError(lineNum, reason));
        }
        currentCard.notes.push(remarque);
      }
    } else if (propName === 'CATEGORIES') {
      const cats = splitUnescaped(rawValue, ',').map((c) => unescapeVcardText(c).trim()).filter(Boolean);
      currentCard.categories.push(...cats);
    }
  }

  if (currentCard !== null) {
    errors.push({ line: lines[lines.length - 1].lineNum, reason: 'END:VCARD manquant' });
  }

  return {
    valid: errors.length === 0,
    errors,
    structureErrors: errors.filter((e) => !valueErrors.includes(e)),
    cards
  };
}

/**
 * Convertit une carte vCard analysée en objet fiche conforme au modèle interne du projet.
 * Si l'email ou un téléphone retenu est invalide, son erreur est ajoutée à la carte.
 *
 * @param {Object} card - Carte intermédiaire issue de parseVcard
 * @returns {Object} Fiche prospect normalisée
 */
function buildFicheFromCard(card) {
  // WORK en priorité pour l'email et Téléphone1, CELL en priorité pour Téléphone2
  const choisir = (liste, type) => liste.find((e) => e.types.includes(type)) || liste[0];
  const email = choisir(card.emails, 'WORK');
  const tel1 = choisir(card.tels, 'WORK');
  const tel2 = choisir(card.tels.filter((t) => t !== tel1), 'CELL');

  // Les autres emails et téléphones sont ignorés, même s'ils sont invalides
  for (const choix of [email, tel1, tel2]) {
    if (choix && choix.error) card.cardErrors.push(choix.error);
  }

  return {
    // Première catégorie qui correspond à l'un des 13 domaines officiels
    domaine: card.categories.find((c) => DOMAINES_OFFICIELS.includes(c)) || '',
    nom: card.n ? card.n.nom : '',
    prenom: card.n ? card.n.prenom : '',
    entreprise: card.org,
    fonction: card.title,
    email: email ? email.value : '',
    telephone1: tel1 ? tel1.value : '',
    telephone2: tel2 ? tel2.value : '',
    remarque: card.notes.join('; ')
  };
}

module.exports = { parseVcard };
