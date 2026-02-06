/**
 * Decode HTML entities in a string
 * Handles numeric entities (&#246;), hex entities (&#xF6;), and named entities (&ouml;)
 * @param {string} text - Text potentially containing HTML entities
 * @returns {string} - Decoded text
 */
export function decodeHtmlEntities(text) {
  if (!text || typeof text !== 'string') return text;

  // Named entities map (common Swedish and European characters)
  const namedEntities = {
    '&quot;': '"',
    '&apos;': "'",
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&nbsp;': ' ',
    // Swedish
    '&ouml;': 'ö', '&Ouml;': 'Ö',
    '&auml;': 'ä', '&Auml;': 'Ä',
    '&aring;': 'å', '&Aring;': 'Å',
    // German
    '&uuml;': 'ü', '&Uuml;': 'Ü',
    '&szlig;': 'ß',
    // French
    '&eacute;': 'é', '&Eacute;': 'É',
    '&egrave;': 'è', '&Egrave;': 'È',
    '&ecirc;': 'ê', '&Ecirc;': 'Ê',
    '&agrave;': 'à', '&Agrave;': 'À',
    '&acirc;': 'â', '&Acirc;': 'Â',
    '&ccedil;': 'ç', '&Ccedil;': 'Ç',
    // Spanish
    '&ntilde;': 'ñ', '&Ntilde;': 'Ñ',
    '&iquest;': '¿', '&iexcl;': '¡',
    // Other common
    '&deg;': '°',
    '&copy;': '©',
    '&reg;': '®',
    '&trade;': '™',
    '&euro;': '€',
    '&pound;': '£',
    '&yen;': '¥',
    '&cent;': '¢',
    '&mdash;': '—',
    '&ndash;': '–',
    '&hellip;': '…',
    '&laquo;': '«',
    '&raquo;': '»',
  };

  let result = text;

  // Decode numeric entities (decimal) like &#246;
  result = result.replace(/&#(\d+);/g, (match, code) => {
    const num = parseInt(code, 10);
    return num > 0 ? String.fromCharCode(num) : match;
  });

  // Decode numeric entities (hex) like &#xF6;
  result = result.replace(/&#x([0-9a-fA-F]+);/g, (match, code) => {
    const num = parseInt(code, 16);
    return num > 0 ? String.fromCharCode(num) : match;
  });

  // Decode named entities
  for (const [entity, char] of Object.entries(namedEntities)) {
    result = result.split(entity).join(char);
  }

  return result;
}

export default decodeHtmlEntities;
