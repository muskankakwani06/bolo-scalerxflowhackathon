/**
 * Everyday symptom phrases -> plain medical meaning.
 *
 * Each entry lists spoken variants (Roman, Devanagari, Odia). Matching is a
 * normalised substring match, so keep variants short and specific.
 *
 * kind:
 *   "symptom" - shown to the doctor as a phrase chip
 *   "body"    - a body part, used to fill "location"
 *   "med"     - a medicine described by the patient (never guessed further)
 *   "red"     - emergency sign: stops the intake and marks the patient RED
 *
 * Add entries freely; tests in test/triage.test.js cover the red flags.
 */
export const GLOSSARY = [
  // --- Emergency signs (from the brief) ---
  { kind: "red", english: "chest pain", variants: [
    "chhati mein dard", "chhati me dard", "seene mein dard", "seene me dard", "chest pain",
    "chest mein dard", "chest me dard", "chest mein pressure", "chest me pressure", "chest pressure",
    "छाती में दर्द", "सीने में दर्द", "छाती में दरद", "छाती दरद", "ଛାତି ବିନ୍ଧା", "ଛାତି ଯନ୍ତ୍ରଣା", "ଛାତିରେ ଯନ୍ତ୍ରଣା"] },
  { kind: "red", english: "breathlessness", variants: [
    "saans phool", "sans phool", "saans nahi", "saans lene mein", "saans lene me", "breathless",
    "can't breathe", "short of breath", "सांस फूल", "सांस नहीं", "सांस लेने में", "दम फूल", "सांस फुलात",
    "ନିଶ୍ୱାସ ନେବାରେ କଷ୍ଟ", "ନିଶ୍ୱାସ ନେଇପାରୁନି"] },
  { kind: "red", english: "heavy bleeding", variants: [
    "bahut khoon", "khoon beh", "khoon nikal", "खून निकल", "khoon aa raha", "khoon gir", "heavy bleeding", "bleeding",
    "बहुत खून", "खून बह", "खून आ रहा", "खून गिर", "खून के उल्टी", "खून की उल्टी", "ରକ୍ତ ବାହାରୁଛି", "ବହୁତ ରକ୍ତ"] },
  { kind: "red", english: "fainting", variants: [
    "behosh", "faint", "fainted", "fainting", "behoshi", "ghash aa", "बेहोश", "गश आ", "ବେହୋଶ", "ମୁର୍ଚ୍ଛା"] },

  // --- Everyday symptom phrases ---
  { kind: "symptom", english: "lower back pain / weakness", variants: [
    "kamar baith gayi", "kamar baith gai", "kamar baith gail", "कमर बैठ गई", "कमर बइठ गइल", "कमर बैठ गयी"] },
  { kind: "symptom", english: "lower back pain", variants: [
    "kamar dard", "kamar mein dard", "kamar me dard", "कमर दर्द", "कमर में दर्द", "कमर में दरद", "कमर दरद", "ଅଣ୍ଟା ବିନ୍ଧା"] },
  { kind: "symptom", english: "nausea / uneasiness", variants: ["jee ghabra", "ji ghabra", "जी घबरा", "जी मिचला"] },
  { kind: "symptom", english: "dizziness", variants: ["chakkar", "चक्कर", "ମୁଣ୍ଡ ବୁଲାଉଛି"] },
  { kind: "symptom", english: "fever", variants: ["bukhar", "bukhaar", "taap", "fever", "बुखार", "ताप", "ଜ୍ୱର", "ଜର"] },
  { kind: "symptom", english: "cough", variants: ["khansi", "khaansi", "cough", "खांसी", "ଖାଁସି", "କାଶ"] },
  { kind: "symptom", english: "cold / runny nose", variants: ["sardi", "zukam", "jukam", "सर्दी", "जुकाम", "ଥଣ୍ଡା"] },
  { kind: "symptom", english: "abdominal pain", variants: [
    "pet dard", "pet mein dard", "pet me dard", "पेट दर्द", "पेट में दर्द", "पेट में दरद", "पेट दरद", "ପେଟ ବିନ୍ଧା"] },
  { kind: "symptom", english: "diarrhoea", variants: ["dast", "loose motion", "दस्त", "पतला पैखाना", "ଝାଡ଼ା"] },
  { kind: "symptom", english: "vomiting", variants: ["ulti", "vomit", "vomiting", "उल्टी", "ବାନ୍ତି"] },
  { kind: "symptom", english: "burning urination", variants: [
    "peshab mein jalan", "peshab me jalan", "पेशाब में जलन", "पिसाब में जलन", "ପରିସ୍ରା ଜଳା", "ପରିସ୍ରା କଲେ ଜଳେ"] },
  { kind: "symptom", english: "headache", variants: [
    "sir dard", "sar dard", "sir mein dard", "सिर दर्द", "सर दर्द", "सिर में दर्द", "मूड़ी दरद", "माथा दरद", "ମୁଣ୍ଡ ବିନ୍ଧା"] },
  { kind: "symptom", english: "knee pain", variants: ["ghutne mein dard", "ghutna dard", "घुटने में दर्द", "ठेहुना दरद", "ଆଣ୍ଠୁ ବିନ୍ଧା"] },
  { kind: "symptom", english: "joint pain", variants: ["jodon mein dard", "jodo me dard", "जोड़ों में दर्द", "गठिया", "ଗଣ୍ଠି ବିନ୍ଧା"] },
  { kind: "symptom", english: "weakness / fatigue", variants: ["kamzori", "kamjori", "कमजोरी", "ଦୁର୍ବଳ"] },
  { kind: "symptom", english: "loss of appetite", variants: ["bhookh nahi", "bhukh nahi", "भूख नहीं", "भूख ना लागे", "ଭୋକ ହେଉନି"] },
  { kind: "symptom", english: "itching", variants: ["khujli", "खुजली", "କୁଣ୍ଡେଇ"] },
  { kind: "symptom", english: "numbness / tingling", variants: ["sunn", "jhunjhuni", "सुन्न", "झुनझुनी"] },
  { kind: "symptom", english: "heartburn / acidity", variants: [
    "seene mein jalan", "chhati mein jalan", "khatti dakar", "सीने में जलन", "छाती में जलन", "खट्टी डकार"] },

  // --- Body parts (for "where") ---
  { kind: "body", english: "lower back", variants: ["kamar", "कमर", "ଅଣ୍ଟା"] },
  { kind: "body", english: "abdomen", variants: ["pet", "पेट", "ପେଟ"] },
  { kind: "body", english: "head", variants: ["sir", "sar", "सिर", "मूड़ी", "माथा", "ମୁଣ୍ଡ"] },
  { kind: "body", english: "chest", variants: ["chhati", "seena", "chest", "छाती", "सीना", "ଛାତି"] },
  { kind: "body", english: "knee", variants: ["ghutna", "ghutne", "घुटना", "घुटने", "ठेहुना", "ଆଣ୍ଠୁ"] },
  { kind: "body", english: "leg / foot", variants: ["pair", "paon", "पैर", "गोड़", "ଗୋଡ଼"] },
  { kind: "body", english: "throat", variants: ["gala", "गला", "ଗଳା", "ତଣ୍ଟି"] },
  { kind: "body", english: "tooth", variants: ["daant", "dant", "दांत", "ଦାନ୍ତ"] },
  { kind: "body", english: "eye", variants: ["aankh", "आंख", "ଆଖି"] },
  { kind: "body", english: "ear", variants: ["kaan", "कान", "କାନ"] },
  { kind: "body", english: "joints", variants: ["jod", "जोड़", "ଗଣ୍ଠି"] },

  // --- Medicines as patients describe them (kept as "check with patient") ---
  { kind: "med", english: "yellow tablet (name unknown)", variants: ["peeli goli", "pili goli", "पीली गोली", "पियर गोली", "ହଳଦିଆ ଗୋଳି"] },
  { kind: "med", english: "white tablet (name unknown)", variants: ["safed goli", "सफेद गोली", "उज्जर गोली", "ଧଳା ଗୋଳି", "ଧଳା ଔଷଧ"] },
  { kind: "med", english: "red capsule (name unknown)", variants: ["lal capsule", "लाल कैप्सूल"] },
];
