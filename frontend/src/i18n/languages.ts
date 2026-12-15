export type AppLanguage =
  | 'en'
  | 'or'
  | 'hi'
  | 'sat'
  | 'bn'
  | 'te'
  | 'ta'
  | 'mr'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'pa'
  | 'as'
  | 'ur'
  | 'mai'
  | 'ks'
  | 'ne'
  | 'sd'
  | 'kok'
  | 'doi'
  | 'mni'
  | 'brx'
  | 'sa'

export interface LanguageConfig {
  code: AppLanguage
  name: string
  nativeName: string
  speechCode: string
  fallbackSpeechCode: string
}

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  { code: 'en', name: 'English', nativeName: 'English', speechCode: 'en-IN', fallbackSpeechCode: 'en-IN' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ', speechCode: 'or-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', speechCode: 'hi-IN', fallbackSpeechCode: 'en-IN' },
  { code: 'sat', name: 'Santali', nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ', speechCode: 'sat-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', speechCode: 'bn-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', speechCode: 'te-IN', fallbackSpeechCode: 'en-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', speechCode: 'ta-IN', fallbackSpeechCode: 'en-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', speechCode: 'mr-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', speechCode: 'gu-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', speechCode: 'kn-IN', fallbackSpeechCode: 'en-IN' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', speechCode: 'ml-IN', fallbackSpeechCode: 'en-IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', speechCode: 'pa-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', speechCode: 'as-IN', fallbackSpeechCode: 'bn-IN' },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', speechCode: 'ur-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'mai', name: 'Maithili', nativeName: 'मैथिली', speechCode: 'mai-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'ks', name: 'Kashmiri', nativeName: 'کٲشُر', speechCode: 'ks-IN', fallbackSpeechCode: 'ur-IN' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', speechCode: 'ne-NP', fallbackSpeechCode: 'hi-IN' },
  { code: 'sd', name: 'Sindhi', nativeName: 'سنڌي', speechCode: 'sd-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'kok', name: 'Konkani', nativeName: 'कोंकणी', speechCode: 'kok-IN', fallbackSpeechCode: 'mr-IN' },
  { code: 'doi', name: 'Dogri', nativeName: 'डोगरी', speechCode: 'doi-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'mni', name: 'Manipuri', nativeName: 'ꯃꯩꯇꯩꯂꯣꯟ', speechCode: 'mni-IN', fallbackSpeechCode: 'en-IN' },
  { code: 'brx', name: 'Bodo', nativeName: 'बर\'', speechCode: 'brx-IN', fallbackSpeechCode: 'hi-IN' },
  { code: 'sa', name: 'Sanskrit', nativeName: 'संस्कृतम्', speechCode: 'sa-IN', fallbackSpeechCode: 'hi-IN' },
]

export const LANGUAGE_MAP: Record<AppLanguage, LanguageConfig> = Object.fromEntries(
  SUPPORTED_LANGUAGES.map((l) => [l.code, l]),
) as Record<AppLanguage, LanguageConfig>

/**
 * Returns the primary BCP-47 speech code for SpeechRecognition,
 * or falls back automatically if the browser rejects the primary code.
 */
export function getSpeechRecognitionCode(lang: AppLanguage, useFallback = false): string {
  const cfg = LANGUAGE_MAP[lang] ?? LANGUAGE_MAP.en
  return useFallback ? cfg.fallbackSpeechCode : cfg.speechCode
}

export interface TranslationEntry {
  sosTitle: string
  sosSubtitle: string
  submitSos: string
  voiceInput: string
  navHospitals: string
  navSimulation: string
}

export const TRANSLATIONS: Record<AppLanguage, TranslationEntry> = {
  en: {
    sosTitle: 'Multilingual SOS Intake',
    sosSubtitle: 'Describe the emergency in any of 23 supported languages.',
    submitSos: 'Parse & Dispatch SOS',
    voiceInput: 'Voice SOS',
    navHospitals: 'Trauma & Hospital Grid',
    navSimulation: 'Simulation & Audit',
  },
  or: {
    sosTitle: 'ବହୁଭାଷୀ SOS ଗ୍ରହଣ',
    sosSubtitle: '୨୩ଟି ଭାଷାରୁ ଯେକୌଣସି ଭାଷାରେ ଜରୁରୀକାଳୀନ ପରିସ୍ଥିତି ଜଣାନ୍ତୁ।',
    submitSos: 'SOS ପଠାନ୍ତୁ',
    voiceInput: 'ଭଏସ୍ SOS',
    navHospitals: 'ଟ୍ରମା ଓ ହସ୍ପିଟାଲ ଗ୍ରିଡ୍',
    navSimulation: 'ସିମୁଲେସନ୍ ଓ ଅଡିଟ୍',
  },
  hi: {
    sosTitle: 'बहुभाषी SOS इनटेक',
    sosSubtitle: '23 समर्थित भाषाओं में से किसी में भी आपातकाल की सूचना दें।',
    submitSos: 'SOS भेजें',
    voiceInput: 'वॉइस SOS',
    navHospitals: 'ट्रॉमा और अस्पताल ग्रिड',
    navSimulation: 'सिमुलेशन और ऑडिट',
  },
  sat: {
    sosTitle: 'ᱟᱭᱢᱟ ᱯᱟᱹᱨᱥᱤ SOS',
    sosSubtitle: '᱒᱓ ᱜᱚᱴᱟᱝ ᱯᱟᱹᱨᱥᱤ ᱛᱮ ᱡᱟᱦᱟᱸᱱ ᱟᱯᱚᱛ ᱠᱟᱛᱷᱟ ᱞᱟᱹᱭ ᱢᱮ᱾',
    submitSos: 'SOS ᱵᱷᱮᱡᱟᱭ ᱢᱮ',
    voiceInput: 'ᱟᱲᱟᱝ SOS',
    navHospitals: 'ᱴᱨᱚᱢᱟ ᱟᱨ ᱦᱟᱥᱯᱟᱛᱟᱞ ᱜᱨᱤᱰ',
    navSimulation: 'ᱥᱤᱢᱩᱞᱮᱥᱚᱱ ᱟᱨ ᱚᱰᱤᱴ',
  },
  bn: {
    sosTitle: 'বহুভাষিক SOS গ্রহণ',
    sosSubtitle: '২৩টি সমর্থিত ভাষার যেকোনো একটিতে জরুরি অবস্থা জানান।',
    submitSos: 'SOS পাঠান',
    voiceInput: 'ভয়েস SOS',
    navHospitals: 'ট্রমা ও হাসপাতাল গ্রিড',
    navSimulation: 'সিমুলেশন ও অডিট',
  },
  te: {
    sosTitle: 'బహుభాషా SOS స్వీకరణ',
    sosSubtitle: '23 భాషలలో ఏదైనా ఒకదానిలో అత్యవసర పరిస్థితిని తెలియజేయండి.',
    submitSos: 'SOS పంపండి',
    voiceInput: 'వాయిస్ SOS',
    navHospitals: 'ట్రామా & ఆసుపత్రి గ్రిడ్',
    navSimulation: 'సిమ్యులేషన్ & ఆడిట్',
  },
  ta: {
    sosTitle: 'பன்மொழி SOS வரவேற்பு',
    sosSubtitle: '23 மொழிகளில் ஏதேனும் ஒன்றில் அவசர நிலையை தெரிவிக்கவும்.',
    submitSos: 'SOS அனுப்பு',
    voiceInput: 'குரல் SOS',
    navHospitals: 'ட்ராமா & மருத்துவமனை கட்டம்',
    navSimulation: 'சிமுலேஷன் & தணிக்கை',
  },
  mr: {
    sosTitle: 'बहुभाषिक SOS नोंदणी',
    sosSubtitle: '२३ पैकी कोणत्याही भाषेत आपत्कालीन परिस्थिती कळवा.',
    submitSos: 'SOS पाठवा',
    voiceInput: 'व्हॉइस SOS',
    navHospitals: 'ट्रॉमा आणि रुग्णालय ग्रिड',
    navSimulation: 'सिम्युलेशन आणि ऑडिट',
  },
  gu: {
    sosTitle: 'બહુભાષી SOS ઇનટેક',
    sosSubtitle: '૨૩ ભાષાઓમાંથી કોઈપણમાં કટોકટીની જાણ કરો.',
    submitSos: 'SOS મોકલો',
    voiceInput: 'વૉઇસ SOS',
    navHospitals: 'ટ્રોમા અને હોસ્પિટલ ગ્રીડ',
    navSimulation: 'સિમ્યુલેશન અને ઓડિટ',
  },
  kn: {
    sosTitle: 'ಬಹುಭಾಷಾ SOS ಸ್ವೀಕಾರ',
    sosSubtitle: '23 ಭಾಷೆಗಳಲ್ಲಿ ಯಾವುದಾದರೂ ಒಂದರಲ್ಲಿ ತುರ್ತು ಪರಿಸ್ಥಿತಿಯನ್ನು ತಿಳಿಸಿ.',
    submitSos: 'SOS ಕಳುಹಿಸಿ',
    voiceInput: 'ಧ್ವನಿ SOS',
    navHospitals: 'ಟ್ರಾಮಾ & ಆಸ್ಪತ್ರೆ ಗ್ರಿಡ್',
    navSimulation: 'ಸಿಮ್ಯುಲೇಶನ್ & ಆಡಿಟ್',
  },
  ml: {
    sosTitle: 'ബഹുഭാഷാ SOS സ്വീകരണം',
    sosSubtitle: '23 ഭാഷകളിൽ ഏതെങ്കിലും ഒന്നിൽ അടിയന്തരാവസ്ഥ അറിയിക്കുക.',
    submitSos: 'SOS അയയ്ക്കുക',
    voiceInput: 'വോയ്സ് SOS',
    navHospitals: 'ട്രോമ & ഹോസ്പിറ്റൽ ഗ്രിഡ്',
    navSimulation: 'സിമുലേഷൻ & ഓഡിറ്റ്',
  },
  pa: {
    sosTitle: 'ਬਹੁ-ਭਾਸ਼ਾਈ SOS',
    sosSubtitle: '23 ਭਾਸ਼ਾਵਾਂ ਵਿੱਚੋਂ ਕਿਸੇ ਵਿੱਚ ਵੀ ਐਮਰਜੈਂਸੀ ਦੀ ਸੂਚਨਾ ਦਿਓ।',
    submitSos: 'SOS ਭੇਜੋ',
    voiceInput: 'ਵੌਇਸ SOS',
    navHospitals: 'ਟਰਾਮਾ ਅਤੇ ਹਸਪਤਾਲ ਗਰਿੱਡ',
    navSimulation: 'ਸਿਮੂਲੇਸ਼ਨ ਅਤੇ ਆਡਿਟ',
  },
  as: {
    sosTitle: 'বহুভাষিক SOS গ্ৰহণ',
    sosSubtitle: '২৩টা ভাষাৰ যিকোনো এটাত জৰুৰীকালীন অৱস্থা জনাওক।',
    submitSos: 'SOS পঠাওক',
    voiceInput: 'ভইচ SOS',
    navHospitals: 'ট্ৰমা আৰু হাস্পতাল গ্ৰিড',
    navSimulation: 'চিমুলেশ্যন আৰু অডিট',
  },
  ur: {
    sosTitle: 'کثیر لسانی SOS',
    sosSubtitle: '23 زبانوں میں سے کسی میں بھی ہنگامی صورتحال کی اطلاع دیں۔',
    submitSos: 'SOS بھیجیں',
    voiceInput: 'وائس SOS',
    navHospitals: 'ٹراما اور ہسپتال گرڈ',
    navSimulation: 'سمولیشن اور آڈٹ',
  },
  mai: {
    sosTitle: 'बहुभाषी SOS',
    sosSubtitle: '२३ भाषा मे सँ कोनो मे आपातकालक सूचना दिअ।',
    submitSos: 'SOS पठाउ',
    voiceInput: 'आवाज SOS',
    navHospitals: 'ट्रमा आ अस्पताल ग्रिड',
    navSimulation: 'सिमुलेशन आ ऑडिट',
  },
  ks: {
    sosTitle: 'کثیر لسانی SOS',
    sosSubtitle: '23 زبانن منز کُنہِ تہِ زبانہِ منز ہنگامی صورتحال بیان کٔرو۔',
    submitSos: 'SOS سوزو',
    voiceInput: 'آواز SOS',
    navHospitals: 'ٹراما تہٕ ہسپتال گرڈ',
    navSimulation: 'سمولیشن تہٕ آڈٹ',
  },
  ne: {
    sosTitle: 'बहुभाषी SOS',
    sosSubtitle: '२३ भाषाहरू मध्ये कुनै पनि भाषामा आपतकालीन जानकारी दिनुहोस्।',
    submitSos: 'SOS पठाउनुहोस्',
    voiceInput: 'आवाज SOS',
    navHospitals: 'ट्रमा र अस्पताल ग्रिड',
    navSimulation: 'सिमुलेशन र अडिट',
  },
  sd: {
    sosTitle: 'گھڻ لساني SOS',
    sosSubtitle: '23 ٻولين مان ڪنھن بہ ٻوليءَ ۾ هنگامي صورتحال ٻڌايو.',
    submitSos: 'SOS موڪليو',
    voiceInput: 'آواز SOS',
    navHospitals: 'ٽراما ۽ اسپتال گرڊ',
    navSimulation: 'سموليشن ۽ آڊٽ',
  },
  kok: {
    sosTitle: 'बहुभाशीक SOS',
    sosSubtitle: '२३ भाशां मदल्या खंयच्याय भाशेंत आणीबाणीची म्हायती दियात.',
    submitSos: 'SOS धाडात',
    voiceInput: 'आवाज SOS',
    navHospitals: 'ट्रॉमा आनी हॉस्पिटल ग्रीड',
    navSimulation: 'सिम्युलेशन आनी ऑडिट',
  },
  doi: {
    sosTitle: 'बहुभाषी SOS',
    sosSubtitle: '23 भाशाएं च कुसै च बी आपात स्थिति दी जानकारी देओ।',
    submitSos: 'SOS भेजो',
    voiceInput: 'आवाज SOS',
    navHospitals: 'ट्रॉमा ते अस्पताल ग्रिड',
    navSimulation: 'सिमुलेशन ते ऑडिट',
  },
  mni: {
    sosTitle: 'ꯂꯣꯟ ꯀꯌꯥꯒꯤ SOS',
    sosSubtitle: 'ꯂꯣꯟ ꯲꯳ ꯒꯤ ꯃꯅꯨꯡꯗ ꯑꯃꯗ ꯈꯨꯗꯣꯡꯊꯤꯕ ꯐꯣꯡꯗꯣꯛꯄꯤꯌꯨ꯫',
    submitSos: 'SOS ꯊꯥꯕꯤꯌꯨ',
    voiceInput: 'ꯈꯣꯟꯖꯦꯜ SOS',
    navHospitals: 'ꯇ꯭ꯔꯣꯃꯥ ꯑꯃꯁꯨꯡ ꯍꯣꯁ꯭ꯄꯤꯇꯥꯜ ꯒ꯭ꯔꯤꯗ',
    navSimulation: 'ꯁꯤꯃꯨꯂꯦꯁꯟ ꯑꯃꯁꯨꯡ ꯑꯣꯗꯤꯠ',
  },
  brx: {
    sosTitle: 'गोबां राव SOS',
    sosSubtitle: '23 रावनि गेजेराव जायखिजाया मोनसेयाव गोनांथि खौरां हो।',
    submitSos: 'SOS दैथायहर',
    voiceInput: 'गारां SOS',
    navHospitals: 'ट्रमा आरो हस्पिताल ग्रिड',
    navSimulation: 'सिमुलेसन आरो अदित',
  },
  sa: {
    sosTitle: 'बहुभाषिकम् SOS',
    sosSubtitle: '२३ भाषासु कस्यामपि आपत्कालिकां स्थितिं सूचयतु।',
    submitSos: 'SOS प्रेषयतु',
    voiceInput: 'ध्वनि SOS',
    navHospitals: 'ट्रॉमा चिकित्सालय जालम्',
    navSimulation: 'अनुकरणं परीक्षणं च',
  },
}
