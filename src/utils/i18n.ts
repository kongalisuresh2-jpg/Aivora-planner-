import type { ExplanationLanguage, UserRole } from '../types/aivora';

export interface TrilingualText {
  en: string;
  te: string;
  hi: string;
}

export const ROLE_OPTIONS: Array<{
  value: UserRole;
  label: TrilingualText;
  hint: TrilingualText;
}> = [
  {
    value: 'Event Organizer',
    label: {
      en: 'Event Organizer',
      te: 'ఈవెంట్ ఆర్గనైజర్ (నిర్వాహకుడు)',
      hi: 'इवेंट ऑर्गनाइज़र (आयोजक)',
    },
    hint: {
      en: 'Full end-to-end execution, vendors, and run-of-show control',
      te: 'పూర్తి ఈవెంట్ నిర్వహణ, వెండర్లు మరియు షెడ్యూల్ నియంత్రణ',
      hi: 'पूरे इवेंट का संचालन, वेंडर्स और समय-सारणी का नियंत्रण',
    },
  },
  {
    value: 'Student',
    label: {
      en: 'Student',
      te: 'విద్యార్థి (Student)',
      hi: 'छात्र (Student)',
    },
    hint: {
      en: 'Campus permissions, volunteer teams, and budget-friendly ideas',
      te: 'క్యాంపస్ అనుమతులు, వాలంటీర్ బృందాలు మరియు తక్కువ ఖర్చు ప్రణాళిక',
      hi: 'कैंपस अनुमतियाँ, वॉलंटियर टीम और कम बजट वाले उपाय',
    },
  },
  {
    value: 'College Management',
    label: {
      en: 'College Management',
      te: 'కళాశాల యాజమాన్యం (College Management)',
      hi: 'कॉलेज प्रबंधन (College Management)',
    },
    hint: {
      en: 'Approvals, campus safety, governance, and institutional outcomes',
      te: 'అనుమతులు, క్యాంపస్ భద్రత, నియమాలు మరియు కళాశాల లక్ష్యాలు',
      hi: 'मंजूरी, कैंपस सुरक्षा, नियम और संस्थान के लक्ष्य',
    },
  },
  {
    value: 'Sponsor',
    label: {
      en: 'Sponsor',
      te: 'స్పాన్సర్ (ప్రాయోజకుడు)',
      hi: 'स्पॉन्सर (प्रायोजक)',
    },
    hint: {
      en: 'Brand visibility, booth value, audience reach, and sponsorship ROI',
      te: 'బ్రాండ్ ప్రచారం, స్టాల్ విలువ, ప్రేక్షకుల చేరిక మరియు స్పాన్సర్ ప్రయోజనం',
      hi: 'ब्रांड प्रचार, स्टॉल का लाभ, दर्शकों तक पहुँच और स्पॉन्सरशिप वैल्यू',
    },
  },
  {
    value: 'Faculty Coordinator',
    label: {
      en: 'Faculty Coordinator',
      te: 'ఫ్యాకల్టీ కోఆర్డినేటర్',
      hi: 'फैकल्टी कोऑर्डिनेटर',
    },
    hint: {
      en: 'Academic alignment, guest speaker care, and student oversight',
      te: 'విద్యా సమన్వయం, అతిథి వక్తల ఏర్పాట్లు మరియు విద్యార్థుల మార్గదర్శకత్వం',
      hi: 'शैक्षणिक समन्वय, अतिथि वक्ताओं की देखभाल और छात्रों का मार्गदर्शन',
    },
  },
  {
    value: 'Volunteer / Club Lead',
    label: {
      en: 'Volunteer / Club Lead',
      te: 'వాలంటీర్ / క్లబ్ లీడ్',
      hi: 'वॉलंटियर / क्लब लीड',
    },
    hint: {
      en: 'On-ground registration, stage flow, and attendee assistance',
      te: 'రిజిస్ట్రేషన్ డెస్క్, స్టేజ్ నిర్వహణ మరియు అతిథుల సహాయం',
      hi: 'रजिस्ट्रेशन डेस्क, मंच संचालन और मेहमानों की सहायता',
    },
  },
  {
    value: 'Other',
    label: {
      en: 'Other',
      te: 'ఇతరులు (Other)',
      hi: 'अन्य (Other)',
    },
    hint: {
      en: 'General event stakeholder view',
      te: 'సాధారణ ఈవెంట్ భాగస్వామి దృక్పథం',
      hi: 'सामान्य इवेंट भागीदार दृष्टिकोण',
    },
  },
];

export const SECTION_TITLES: Record<
  | 'landingAgents'
  | 'landingWorkflow'
  | 'studio'
  | 'commandCenter'
  | 'commandFeed'
  | 'overview'
  | 'budget'
  | 'timeline'
  | 'food'
  | 'venue'
  | 'tasks'
  | 'risks'
  | 'audit',
  TrilingualText
> = {
  landingAgents: {
    en: 'Master orchestration with specialized AI agents.',
    te: 'ప్రత్యేక AI ఏజెంట్లతో సమన్వయ ప్రణాళిక.',
    hi: 'विशेषज्ञ AI एजेंटों के साथ एकीकृत योजना।',
  },
  landingWorkflow: {
    en: 'Four steps from brief to validated execution.',
    te: 'మీ ఆలోచన నుండి తనిఖీ చేసిన పూర్తి ప్లాన్ వరకు నాలుగు దశలు.',
    hi: 'आपकी जानकारी से जाँची हुई पूरी योजना तक चार आसान कदम।',
  },
  studio: {
    en: 'Describe or Configure Your Event',
    te: 'మీ ఈవెంట్ వివరాలను వివరించండి లేదా నమోదు చేయండి',
    hi: 'अपने इवेंट का विवरण लिखें या चुनें',
  },
  commandCenter: {
    en: 'AI Command Center',
    te: 'AI కమాండ్ సెంటర్ (ప్రత్యక్ష పర్యవేక్షణ)',
    hi: 'AI कमांड सेंटर (लाइव निगरानी)',
  },
  commandFeed: {
    en: 'Live Activity Feed',
    te: 'లైవ్ యాక్టివిటీ ఫీడ్',
    hi: 'लाइव गतिविधि फ़ीड',
  },
  overview: {
    en: 'A. Event Overview',
    te: 'A. ఈవెంట్ అవలోకనం (సారాంశం)',
    hi: 'A. इवेंट का सारांश (ओवरव्यू)',
  },
  budget: {
    en: 'B. Budget Breakdown',
    te: 'B. బడ్జెట్ వివరాలు',
    hi: 'B. बजट का विवरण',
  },
  timeline: {
    en: 'C. Event Timeline',
    te: 'C. ఈవెంట్ టైమ్‌లైన్ (సమయ పట్టిక)',
    hi: 'C. इवेंट समय-सारणी (टाइमलाइन)',
  },
  food: {
    en: 'D. Food Planner',
    te: 'D. ఆహారం & క్యాటరింగ్ ప్రణాళిక',
    hi: 'D. भोजन और कैटरिंग योजना',
  },
  venue: {
    en: 'E. Venue and Logistics',
    te: 'E. వేదిక & లాజిస్టిక్స్ ఏర్పాట్లు',
    hi: 'E. स्थान और लॉजिस्टिक्स व्यवस्था',
  },
  tasks: {
    en: 'F. Task Manager',
    te: 'F. పనుల జాబితా & గడువులు',
    hi: 'F. कार्य प्रबंधक (टास्क मैनेजर)',
  },
  risks: {
    en: 'G. Risk & Backup Plan',
    te: 'G. సమస్యల అంచనా & బ్యాకప్ ప్లాన్',
    hi: 'G. जोखिम और बैकअप योजना',
  },
  audit: {
    en: 'Final Validation & AI Audit',
    te: 'తుది నాణ్యత తనిఖీ & AI ఆడిట్',
    hi: 'अंतिम सत्यापन और AI ऑडिट',
  },
};

export const SECTION_EXPLANATIONS: Record<
  keyof typeof SECTION_TITLES,
  TrilingualText
> = {
  landingAgents: {
    en: 'A central Master Agent coordinates Budget, Schedule, Food, Venue, Task, and Risk specialists—then verifies everything through an automated quality audit.',
    te: 'కేంద్ర Master Agent బడ్జెట్, షెడ్యూల్, ఆహారం, వేదిక, పనులు మరియు రిస్క్ ఏజెంట్లను సమన్వయం చేసి, ఆడిట్ ద్వారా తప్పులను తనిఖీ చేస్తుంది.',
    hi: 'केंद्रीय Master Agent बजट, समय-सारणी, भोजन, स्थान, कार्य और जोखिम एजेंटों का समन्वय करता है और ऑडिट से सबकी जांच करता है।',
  },
  landingWorkflow: {
    en: 'Describe your event in simple words or fill the form. Our AI team finds missing details, calculates budgets accurately, and gives you an editable plan.',
    te: 'మీ ఈవెంట్‌ను సాధారణ మాటల్లో వివరించండి లేదా ఫారమ్ నింపండి. AI బృందం లోటుపాట్లను గుర్తించి, ఖచ్చితమైన బడ్జెట్‌తో మార్పులకు వీలైన ప్లాన్ ఇస్తుంది.',
    hi: 'अपने इवेंट को आसान शब्दों में लिखें या फॉर्म भरें। AI टीम कमियाँ पहचानकर, सटीक बजट के साथ संपादन योग्य प्लान तैयार करती है।',
  },
  studio: {
    en: 'Write a quick description of your event and let Master Agent extract details and ask follow-up questions, or fill the fields below directly.',
    te: 'మీ ఈవెంట్ గురించి చిన్న వివరణ రాస్తే Master Agent ముఖ్య సమాచారాన్ని తీసుకుని ప్రశ్నలు అడుగుతుంది, లేదా నేరుగా కింద వివరాలు నింపవచ్చు.',
    hi: 'अपने इवेंट का छोटा विवरण लिखें ताकि Master Agent जानकारी निकालकर ज़रूरी सवाल पूछ सके, या सीधे नीचे के बॉक्स भरें।',
  },
  commandCenter: {
    en: 'Watch Master Agent, all six specialized agents, and the Final Quality Auditor collaborate live with real-time error checks.',
    te: 'Master Agent, ఆరు ప్రత్యేక ఏజెంట్లు మరియు నాణ్యత ఆడిటర్ లైవ్‌లో ఎలా కలిసి పనిచేస్తున్నాయో ఇక్కడ చూడండి.',
    hi: 'यहाँ देखें कि Master Agent, सभी छह विशेषज्ञ एजेंट और गुणवत्ता ऑडिटर लाइव कैसे साथ काम करते हैं।',
  },
  commandFeed: {
    en: 'Real-time updates from the server showing agent progress, cross-agent conflicts found, and automatic fixes.',
    te: 'ప్రతి ఏజెంట్ పురోగతి, గుర్తించిన సమస్యలు మరియు ఆటోమేటిక్ దిద్దుబాట్లను చూపే లైవ్ అప్‌డేట్స్.',
    hi: 'हर एजेंट की प्रगति, पकड़े गए टकराव और स्वचालित सुधार दिखाने वाले लाइव अपडेट।',
  },
  overview: {
    en: 'A simple summary of your event, main goals, missing assumptions to confirm, and responsibilities tailored to your role.',
    te: 'మీ ఈవెంట్ సారాంశం, ముఖ్య లక్ష్యాలు, ధృవీకరించాల్సిన అంశాలు మరియు మీ పాత్రకు తగిన బాధ్యతలు.',
    hi: 'आपके इवेंट का सरल सारांश, मुख्य उद्देश्य, जांचने योग्य बातें और आपकी भूमिका की ज़िम्मेदारियाँ।',
  },
  budget: {
    en: 'Shows exact backend-calculated allocations, emergency reserve, estimated vs confirmed costs, and lets you edit or rebalance amounts.',
    te: 'ఖచ్చితమైన బడ్జెట్ లెక్కలు, ఎమర్జెన్సీ నిధి, అంచనా మరియు ఖరారైన ఖర్చులను చూపుతుంది. మీరు వీటిని మార్చుకోవచ్చు.',
    hi: 'सटीक बजट गणना, आपातकालीन रिज़र्व, अनुमानित बनाम पक्के खर्च दिखाता है और आपको राशि बदलने की सुविधा देता है।',
  },
  timeline: {
    en: 'Chronological schedule covering preparation, main activities, and cleanup with team assignments. Add, edit, or delete slots freely.',
    te: 'తయారీ, ప్రధాన కార్యక్రమాలు మరియు శుభ్రతతో కూడిన సమయ పట్టిక. మీరు ఇందులో అంశాలను జోడించవచ్చు లేదా మార్చవచ్చు.',
    hi: 'तैयारी, मुख्य कार्यक्रम और समापन की समय-सारणी। आप इसमें नई गतिविधि जोड़, बदल या हटा सकते हैं।',
  },
  food: {
    en: 'Food quantities calculated for your exact guest count across starters, main course, desserts, and drinks with Veg/Non-Veg support.',
    te: 'మీ అతిథుల సంఖ్య ప్రకారం స్టార్టర్లు, మెయిన్ కోర్స్, డెజర్ట్లు మరియు పానీయాల పరిమాణం మరియు ఖర్చు వివరాలు.',
    hi: 'आपके मेहमानों की संख्या के हिसाब से स्टार्टर, मुख्य भोजन, मिठाई और पेय की मात्रा व लागत का विवरण।',
  },
  venue: {
    en: 'Recommended venue type, seating layout, transport plan, equipment list, and budget-friendly alternatives.',
    te: 'ఈవెంట్‌కు తగిన వేదిక రకం, సీటింగ్ ఏర్పాట్లు, రవాణా, పరికరాల జాబితా మరియు ప్రత్యామ్నాయ సూచనలు.',
    hi: 'सही स्थान का प्रकार, बैठने की व्यवस्था, परिवहन, उपकरणों की सूची और बजट-अनुकूल विकल्प।',
  },
  tasks: {
    en: 'Actionable checklist with assigned owners, deadlines, dependency notes, overdue alerts, and completion checkboxes.',
    te: 'బాధ్యతలు, గడువు తేదీలు, పెండింగ్ హెచ్చరికలు మరియు పూర్తి అయిన పనులను టిక్ చేసే చెక్‌లిస్ట్.',
    hi: 'ज़िम्मेदार व्यक्ति, अंतिम तारीख, देरी की चेतावनी और पूरा होने पर टिक करने वाली कार्य सूची।',
  },
  risks: {
    en: 'Possible event problems, clear backup arrangements, and contingency budget guidance to keep your event safe.',
    te: 'ఈవెంట్‌లో రాగల సమస్యలు, వాటికి బ్యాకప్ ఏర్పాట్లు మరియు అత్యవసర నిధి సూచనలు.',
    hi: 'संभावित समस्याएँ, उनके लिए बैकअप इंतज़ाम और आकस्मिक बजट की सलाह।',
  },
  audit: {
    en: 'Automated backend checks confirming budget math, zero schedule overlaps, food scaling, and task deadlines.',
    te: 'బడ్జెట్ లెక్కలు, సమయ పట్టిక, ఆహార పరిమాణం మరియు గడువులను నిర్ధారించే తుది ఆడిట్ నివేదిక.',
    hi: 'बजट की गणित, समय-सारणी, भोजन मात्रा और कार्य की समय-सीमा की पुष्टि करने वाली अंतिम ऑडिट रिपोर्ट।',
  },
};

export function getRoleTrilingualLabel(role: UserRole): TrilingualText {
  return (
    ROLE_OPTIONS.find((r) => r.value === role)?.label ?? {
      en: role,
      te: role,
      hi: role,
    }
  );
}

export const LANGUAGE_LABELS: Array<{ id: ExplanationLanguage; label: string }> = [
  { id: 'en', label: 'Simple English' },
  { id: 'te', label: 'తెలుగు (Telugu)' },
  { id: 'hi', label: 'हिन्दी (Hindi)' },
];
