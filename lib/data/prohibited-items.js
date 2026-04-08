/**
 * =====================================================================================
 * PROHIBITED PRODUCTS & SERVICES LIST - SHECONOMY PLATFORM
 * =====================================================================================
 * Comprehensive list of prohibited items, services, and content on the Sheconomy platform
 * This list ensures compliance with legal requirements and platform safety standards
 * =====================================================================================
 */

export const prohibitedCategories = [
  {
    id: 1,
    category: "Butcheries",
    title: "Meat & Animal Products",
    description: "Includes but is not limited to dry or wet meat of any animal/bird/insects, etc.",
    keywords: [
      "meat", "butcher", "beef", "pork", "chicken", "mutton", "lamb", "goat", "fish",
      "seafood", "poultry", "duck", "turkey", "rabbit", "venison", "game meat",
      "organ meat", "liver", "kidney", "heart", "tongue", "brain", "marrow",
      "raw meat", "fresh meat", "frozen meat", "dried meat", "jerky", "bacon",
      "sausage", "ham", "salami", "pepperoni", "chorizo", "prosciutto",
      "insects", "crickets", "grasshoppers", "mealworms", "larvae",
      "animal products", "butchery", "slaughterhouse", "abattoir"
    ],
    severity: "high",
    legalBasis: "Food safety regulations and religious considerations",
    reportable: true
  },
  {
    id: 2,
    category: "Counterfeit/Unlicensed Merchandise",
    title: "Counterfeit & Unlicensed Products",
    description: "Includes but is not limited to any brand duplicates and unauthorized retail of brands.",
    keywords: [
      "fake", "replica", "counterfeit", "duplicate", "knockoff", "imitation",
      "unauthorized", "unlicensed", "bootleg", "pirated", "copy", "clone",
      "brand duplicate", "designer replica", "fake branded", "unofficial",
      "unauthentic", "plagiarized", "stolen design", "copyright infringement",
      "trademark violation", "brand infringement", "stolen logo", "fake certificate"
    ],
    severity: "high",
    legalBasis: "Intellectual property laws and trademark protection",
    reportable: true
  },
  {
    id: 3,
    category: "Cryptocurrency & Currency",
    title: "Cryptocurrency & Legal Tender",
    description: "Includes but is not limited to selling of cryptocurrency (e.g., Bitcoin), coins, stamps, postage meters, paper money, etc.",
    keywords: [
      "bitcoin", "cryptocurrency", "crypto", "ethereum", "blockchain", "altcoin",
      "digital currency", "virtual currency", "coin", "token", "mining",
      "wallet", "exchange", "trading", "ico", "nft", "defi", "stablecoin",
      "paper money", "currency", "cash", "banknotes", "legal tender",
      "stamps", "postage", "postal meters", "revenue stamps", "collectible coins",
      "commemorative coins", "bullion", "precious metals trading"
    ],
    severity: "high",
    legalBasis: "Financial regulations and anti-money laundering laws",
    reportable: true
  },
  {
    id: 4,
    category: "Explosive Material",
    title: "Explosives & Dangerous Materials",
    description: "Includes but is not limited to firecrackers, gunpowder, and other chemically designated explosive materials.",
    keywords: [
      "explosive", "bomb", "dynamite", "tnt", "c4", "plastique", "semtex",
      "gunpowder", "black powder", "smokeless powder", "propellant",
      "firecrackers", "fireworks", "pyrotechnics", "rockets", "sparklers",
      "cherry bombs", "m80", "quarter stick", "pipe bomb", "molotov",
      "chemical explosive", "blasting caps", "detonator", "fuse", "primer",
      "ammonium nitrate", "potassium nitrate", "sulfur", "charcoal mixture"
    ],
    severity: "critical",
    legalBasis: "Explosives Act and public safety regulations",
    reportable: true
  },
  {
    id: 5,
    category: "GMO (Genetically Modified Organisms)",
    title: "Genetically Modified Organisms",
    description: "Includes GMO organisms, seeds, bio live cultures, bio materials, etc.",
    keywords: [
      "gmo", "genetically modified", "transgenic", "bioengineered", "gene edited",
      "crispr", "genetic modification", "biotechnology", "synthetic biology",
      "modified seeds", "engineered crops", "bio cultures", "live cultures",
      "bacterial cultures", "viral vectors", "recombinant dna", "plasmids",
      "bio materials", "synthetic organisms", "modified bacteria", "engineered yeast",
      "transgenic plants", "modified animals", "cloned organisms"
    ],
    severity: "high",
    legalBasis: "Biosafety regulations and environmental protection laws",
    reportable: true
  },
  {
    id: 6,
    category: "Hazardous Chemicals & Acids",
    title: "Dangerous Chemicals & Acids",
    description: "Includes but is not limited to hazardous and dangerous items such as acids of any kind and other harmful chemicals.",
    keywords: [
      "acid", "sulfuric acid", "hydrochloric acid", "nitric acid", "phosphoric acid",
      "acetic acid", "formic acid", "carbolic acid", "muriatic acid", "battery acid",
      "corrosive", "caustic", "toxic", "poisonous", "hazardous chemicals",
      "industrial chemicals", "laboratory chemicals", "reagents", "solvents",
      "benzene", "toluene", "acetone", "methanol", "ethanol", "formaldehyde",
      "ammonia", "bleach", "hydrogen peroxide", "sodium hydroxide", "lye",
      "pesticides", "insecticides", "herbicides", "fungicides", "rodenticides"
    ],
    severity: "critical",
    legalBasis: "Chemical safety regulations and hazardous materials laws",
    reportable: true
  },
  {
    id: 7,
    category: "Liquors & Intoxicants",
    title: "Alcoholic Beverages & Intoxicants",
    description: "Includes but is not limited to products such as rum, whiskey, vodka, wine, alcoholic drinks/beverages, and surrogate products.",
    keywords: [
      "alcohol", "liquor", "spirits", "wine", "beer", "rum", "whiskey", "vodka",
      "gin", "tequila", "brandy", "cognac", "champagne", "cocktail", "mixer",
      "alcoholic beverage", "intoxicant", "ethanol", "methanol", "isopropyl",
      "moonshine", "bootleg", "homemade alcohol", "distilled spirits",
      "fermented beverages", "malt liquor", "fortified wine", "aperitif",
      "liqueur", "absinthe", "sake", "soju", "baijiu", "arrack", "palm wine"
    ],
    severity: "high",
    legalBasis: "Excise laws and alcohol licensing regulations",
    reportable: true
  },
  {
    id: 8,
    category: "Lock Breaking Devices",
    title: "Lock Picking & Breaking Tools",
    description: "Includes but is not limited to devices for lock picking, jamming, etc.",
    keywords: [
      "lock pick", "lock picking", "bump key", "master key", "skeleton key",
      "lock pick set", "tension wrench", "rake", "hook pick", "diamond pick",
      "lock breaking", "lock bypass", "lock manipulation", "lock decoder",
      "key duplicator", "key cutter", "lock gun", "electric pick gun",
      "lock pick gun", "snap gun", "jiggler keys", "tryout keys",
      "locksmith tools", "lock picking tools", "breaking and entering tools"
    ],
    severity: "high",
    legalBasis: "Criminal law and burglary prevention regulations",
    reportable: true
  },
  {
    id: 9,
    category: "Lotteries",
    title: "Gambling & Lottery Services",
    description: "Includes but is not limited to selling of lotteries, gambling materials, tickets with a series of numbers used to make money, etc.",
    keywords: [
      "lottery", "gambling", "betting", "wager", "casino", "poker", "blackjack",
      "roulette", "slots", "slot machine", "fruit machine", "jackpot",
      "raffle", "sweepstakes", "contest", "prize draw", "lucky draw",
      "scratch cards", "instant win", "lotto", "powerball", "mega millions",
      "gambling chips", "dice", "playing cards", "roulette wheel",
      "betting tips", "gambling system", "sure win", "fixed odds"
    ],
    severity: "high",
    legalBasis: "Gambling regulations and gaming laws",
    reportable: true
  },
  {
    id: 10,
    category: "Pornography/Adult Toys",
    title: "Adult Content & Services",
    description: "Includes but is not limited to pornographic material, adult games, videos, images, words, nudity, adult toys, offensive and inappropriate content, inducements & messages, escort & dating services, etc.",
    keywords: [
      "porn", "pornography", "adult", "xxx", "sex", "sexual", "erotic", "nude",
      "nudity", "naked", "explicit", "adult toys", "sex toys", "vibrator",
      "dildo", "adult games", "adult videos", "adult images", "adult content",
      "escort", "prostitution", "call girl", "massage parlor", "brothel",
      "dating service", "hookup", "adult dating", "sexual services",
      "inappropriate content", "offensive content", "mature content",
      "adult entertainment", "strip club", "lap dance", "phone sex"
    ],
    severity: "critical",
    legalBasis: "Obscenity laws and platform community standards",
    reportable: true
  },
  {
    id: 11,
    category: "Prescription Drugs, Banned Drugs, Psychotropic Substances, and Drug Paraphernalia",
    title: "Drugs & Controlled Substances",
    description: "Includes but is not limited to substances such as cocaine, marijuana, weed, hash, CBD oil, prescription drugs, etc.",
    keywords: [
      "drugs", "cocaine", "heroin", "methamphetamine", "meth", "mdma", "ecstasy",
      "lsd", "pcp", "ketamine", "fentanyl", "oxycodone", "morphine", "codeine",
      "marijuana", "weed", "cannabis", "hash", "hashish", "ganja", "pot",
      "cbd oil", "thc", "edibles", "vape cartridge", "dab", "concentrate",
      "prescription drugs", "controlled substances", "narcotics", "opioids",
      "stimulants", "depressants", "hallucinogens", "psychedelics",
      "drug paraphernalia", "pipes", "bongs", "rolling papers", "vaporizers",
      "scales", "grinders", "syringes", "needles", "spoons", "tourniquet"
    ],
    severity: "critical",
    legalBasis: "Narcotics and controlled substances laws",
    reportable: true
  },
  {
    id: 12,
    category: "Spying Services/Cameras/Devices",
    title: "Surveillance & Spying Equipment",
    description: "Includes but is not limited to hidden spy cameras and any other devices or services infringing upon personal privacy.",
    keywords: [
      "spy camera", "hidden camera", "surveillance", "spying", "wiretapping",
      "bug", "listening device", "recording device", "covert camera",
      "pinhole camera", "nanny cam", "security camera", "cctv", "webcam",
      "phone tapping", "call interception", "sms interception", "email hacking",
      "password cracking", "keylogger", "trojan", "spyware", "malware",
      "gps tracker", "location tracker", "vehicle tracker", "personal tracker",
      "private investigation", "detective services", "background check"
    ],
    severity: "high",
    legalBasis: "Privacy laws and surveillance regulations",
    reportable: true
  },
  {
    id: 13,
    category: "Tobacco, Cigarettes & E-Cigarettes",
    title: "Tobacco Products & Smoking Devices",
    description: "Includes but is not limited to tobacco-based products, cigarettes, e-cigarettes, and any other nicotine-based products not approved for smoking cessation by the relevant authority.",
    keywords: [
      "tobacco", "cigarette", "cigar", "pipe tobacco", "chewing tobacco", "snuff",
      "snus", "hookah", "shisha", "waterpipe", "bidi", "beedi", "kreteks",
      "e-cigarette", "vape", "vaping", "e-liquid", "vape juice", "nicotine",
      "electronic cigarette", "mod", "atomizer", "cartridge", "pod system",
      "nicotine gum", "nicotine patch", "nicotine lozenge", "cessation aids",
      "smoking accessories", "lighter", "matches", "ashtray", "cigarette holder",
      "rolling papers", "filters", "tobacco pipes", "smoking pipes"
    ],
    severity: "high",
    legalBasis: "Tobacco control laws and public health regulations",
    reportable: true
  },
  {
    id: 14,
    category: "Unauthorized Copies/Prints/Content/Software",
    title: "Pirated & Copyrighted Content",
    description: "Includes but is not limited to unauthorized/unlicensed copies of products such as books, paintings, sculptures, artworks, music, photos, broadcasts, celebrity images, videos, films, scripts, software, and other copyrighted content.",
    keywords: [
      "pirated", "cracked", "hacked", "bootleg", "unauthorized copy", "illegal copy",
      "copyright infringement", "pirated software", "cracked software", "keygen",
      "serial number", "activation key", "license key", "patch", "crack",
      "pirated movies", "pirated music", "pirated books", "pirated games",
      "torrent", "peer-to-peer", "p2p", "file sharing", "warez", "roms",
      "celebrity images", "paparazzi photos", "unauthorized photos", "leaked content",
      "bootleg recordings", "concert recordings", "screeners", "cam rips",
      "stolen artwork", "plagiarized content", "fake certificates", "forged documents"
    ],
    severity: "high",
    legalBasis: "Copyright laws and intellectual property protection",
    reportable: true
  },
  {
    id: 15,
    category: "E-Waste & Scrap",
    title: "Electronic Waste & Hazardous Scrap",
    description: "Includes but is not limited to selling of electronic waste, scrap materials, medical waste, chemical waste, bio waste, etc.",
    keywords: [
      "e-waste", "electronic waste", "scrap", "junk", "broken electronics",
      "old computers", "old phones", "old tablets", "old laptops", "old tvs",
      "circuit boards", "motherboards", "hard drives", "batteries", "old batteries",
      "medical waste", "hospital waste", "biohazard", "infectious waste",
      "pathological waste", "pharmaceutical waste", "sharps", "needles",
      "chemical waste", "toxic waste", "hazardous waste", "industrial waste",
      "bio waste", "biological waste", "contaminated materials", "radioactive waste",
      "asbestos", "lead paint", "mercury", "pcb", "polychlorinated biphenyls"
    ],
    severity: "high",
    legalBasis: "Environmental protection laws and waste management regulations",
    reportable: true
  }
];

/**
 * Additional prohibited patterns and keywords for comprehensive detection
 */
export const prohibitedPatterns = {
  // Financial scams and fraudulent schemes
  financial_scams: [
    "get rich quick", "money back guarantee", "no risk", "guaranteed profit",
    "investment opportunity", "pyramid scheme", "ponzi scheme", "mlm", "network marketing",
    "work from home", "earn money fast", "make money online", "passive income guaranteed"
  ],
  
  // Hate speech and discrimination
  hate_speech: [
    "hate speech", "discriminatory", "racist", "sexist", "homophobic", "transphobic",
    "religious hatred", "ethnic slurs", "offensive language", "harassment", "bullying"
  ],
  
  // Violence and weapons
  violence_weapons: [
    "weapons", "guns", "firearms", "ammunition", "bullets", "knives", "swords",
    "martial arts weapons", "brass knuckles", "pepper spray", "stun gun", "taser",
    "violence", "fighting", "assault", "murder", "killing", "death threats"
  ],
  
  // Medical and pharmaceutical fraud
  medical_fraud: [
    "miracle cure", "instant healing", "alternative medicine", "homeopathic", "herbal medicine",
    "dietary supplements", "weight loss pills", "muscle building", "performance enhancer",
    "medical devices", "prescription", "over the counter", "otc", "pharmacy"
  ]
};

/**
 * Severity levels for prohibited items
 */
export const severityLevels = {
  low: {
    level: 1,
    description: "Minor policy violation",
    action: "Warning and content removal",
    color: "#fbbf24" // yellow
  },
  medium: {
    level: 2,
    description: "Moderate policy violation",
    action: "Content removal and temporary suspension",
    color: "#f97316" // orange
  },
  high: {
    level: 3,
    description: "Serious policy violation",
    action: "Account suspension and content removal",
    color: "#ef4444" // red
  },
  critical: {
    level: 4,
    description: "Severe policy violation",
    action: "Immediate account ban and legal reporting",
    color: "#7c2d12" // dark red
  }
};

/**
 * Get all prohibited keywords in a flat array
 */
export const getAllProhibitedKeywords = () => {
  const categoryKeywords = prohibitedCategories.flatMap(cat => cat.keywords);
  const patternKeywords = Object.values(prohibitedPatterns).flat();
  return [...new Set([...categoryKeywords, ...patternKeywords])];
};

/**
 * Check if content contains prohibited items
 */
export const checkProhibitedContent = (content) => {
  if (!content || typeof content !== 'string') return null;
  
  const lowerContent = content.toLowerCase();
  const violations = [];
  
  // Check categories
  prohibitedCategories.forEach(category => {
    const foundKeywords = category.keywords.filter(keyword => 
      lowerContent.includes(keyword.toLowerCase())
    );
    
    if (foundKeywords.length > 0) {
      violations.push({
        category: category.category,
        title: category.title,
        severity: category.severity,
        foundKeywords: foundKeywords,
        description: category.description,
        legalBasis: category.legalBasis
      });
    }
  });
  
  // Check additional patterns
  Object.entries(prohibitedPatterns).forEach(([patternType, keywords]) => {
    const foundKeywords = keywords.filter(keyword => 
      lowerContent.includes(keyword.toLowerCase())
    );
    
    if (foundKeywords.length > 0) {
      violations.push({
        category: patternType,
        title: patternType.replace('_', ' ').toUpperCase(),
        severity: 'medium',
        foundKeywords: foundKeywords,
        description: `Content contains ${patternType.replace('_', ' ')} related terms`,
        legalBasis: 'Platform community guidelines'
      });
    }
  });
  
  return violations.length > 0 ? violations : null;
};

/**
 * Get severity score for violations
 */
export const getSeverityScore = (violations) => {
  if (!violations || violations.length === 0) return 0;
  
  return Math.max(...violations.map(v => severityLevels[v.severity]?.level || 1));
};

export default prohibitedCategories;