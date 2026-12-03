/**
 * Dutch (nl-NL) Speech Pronunciation Helper using Web Speech API
 */

const DUTCH_LETTER_SPOKEN = {
  ij: 'lange ij',
  IJ: 'hoofdletter lange ij',
  y: 'griekse y',
  Y: 'hoofdletter griekse y',
  w: 'wee',
  q: 'kuu',
  é: 'ee met accent',
  ë: 'ee met trema',
  ï: 'ie met trema',
  ó: 'oo met accent',
  ü: 'uu met trema',
};

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakDutch(text, isSingleLetter = false) {
  if (!isSpeechSupported() || !text) return false;
  try {
    window.speechSynthesis.cancel();
    const spoken = isSingleLetter && DUTCH_LETTER_SPOKEN[text] ? DUTCH_LETTER_SPOKEN[text] : text;
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.lang = 'nl-NL';
    utter.rate = isSingleLetter ? 0.78 : 0.86;
    utter.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices() || [];
    const nlVoice = voices.find(v => v.lang && v.lang.toLowerCase().startsWith('nl-nl'))
      || voices.find(v => v.lang && v.lang.toLowerCase().startsWith('nl'));
    if (nlVoice) utter.voice = nlVoice;

    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}
