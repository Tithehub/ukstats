// Politics Explained: plain, neutral, dictionary-style definitions for education only.
// No slang or insults. Each entry links to a dictionary/reference source.
export type GlossaryGroup =
  | "Spectrum"
  | "Ideologies"
  | "Nationalism & identity"
  | "Ethnicity & society"
  | "UK politics & abbreviations";
export const GLOSSARY_GROUPS: GlossaryGroup[] = [
  "Spectrum",
  "Ideologies",
  "Nationalism & identity",
  "Ethnicity & society",
  "UK politics & abbreviations",
];

export interface GlossaryTerm {
  slug: string;
  term: string;
  aka?: string;
  group: GlossaryGroup;
  short: string;
  detail: string;
  scale?: number; // -4 extreme left … 0 centre … +4 extreme right
  source: { label: string; url: string };
}

const cam = (w: string) => ({
  label: "Cambridge Dictionary",
  url: `https://dictionary.cambridge.org/dictionary/english/${w}`,
});
const brit = (p: string) => ({ label: "Britannica", url: `https://www.britannica.com/topic/${p}` });
const parl = (p: string) => ({
  label: "UK Parliament glossary",
  url: `https://www.parliament.uk/site-information/glossary/${p}/`,
});
const ons = {
  label: "ONS / GOV.UK ethnicity facts",
  url: "https://www.ethnicity-facts-figures.service.gov.uk/style-guide/ethnic-groups/",
};

export const SCALE: { pos: number; label: string; slug: string }[] = [
  { pos: -4, label: "Extreme left", slug: "extreme-left" },
  { pos: -3, label: "Far left", slug: "far-left" },
  { pos: -2, label: "Left", slug: "left-wing" },
  { pos: -1, label: "Centre-left", slug: "centre-left" },
  { pos: 0, label: "Centre", slug: "centrism" },
  { pos: 1, label: "Centre-right", slug: "centre-right" },
  { pos: 2, label: "Right", slug: "right-wing" },
  { pos: 3, label: "Far right", slug: "far-right" },
  { pos: 4, label: "Extreme right", slug: "extreme-right" },
];

export const GLOSSARY: GlossaryTerm[] = [
  // Spectrum
  {
    slug: "political-spectrum",
    term: "Political spectrum",
    group: "Spectrum",
    short: "A way of arranging political views from left to right.",
    detail:
      "The left–right line comes from the French Revolution, when supporters of the king sat on the right and supporters of change on the left. It is a simplification: many people hold views from different parts of it.",
    source: brit("left-politics"),
  },
  {
    slug: "extreme-left",
    term: "Extreme left",
    aka: "Hard left",
    group: "Spectrum",
    scale: -4,
    short:
      "The furthest-left positions, often rejecting parliamentary democracy or private property entirely.",
    detail:
      "Usually describes groups seeking revolutionary change, abolition of capitalism, and sometimes the use of force. Governments use the term for groups that reject democratic processes.",
    source: cam("extreme-left"),
  },
  {
    slug: "far-left",
    term: "Far left",
    aka: "Radical left",
    group: "Spectrum",
    scale: -3,
    short: "Views well to the left of mainstream parties, such as wide public ownership.",
    detail:
      "Can include revolutionary socialists, communists and some anarchists. Not all far-left groups reject elections.",
    source: cam("far-left"),
  },
  {
    slug: "left-wing",
    term: "Left wing",
    group: "Spectrum",
    scale: -2,
    short: "Favours equality, public services, workers' rights and a larger role for the state.",
    detail:
      "In the UK usually associated with Labour, the Greens and others who support redistribution and strong public services.",
    source: cam("left-wing"),
  },
  {
    slug: "centre-left",
    term: "Centre-left",
    group: "Spectrum",
    scale: -1,
    short: "Supports a market economy combined with strong welfare and public services.",
    detail:
      "Often called social democratic. Seeks reform through elected government rather than radical change.",
    source: cam("centre-left"),
  },
  {
    slug: "centrism",
    term: "Centre / Centrism",
    group: "Spectrum",
    scale: 0,
    short: "Views that balance left and right, favouring moderation and compromise.",
    detail:
      "Centrists typically pick policies case by case and avoid strong ideological positions.",
    source: cam("centrism"),
  },
  {
    slug: "centre-right",
    term: "Centre-right",
    group: "Spectrum",
    scale: 1,
    short: "Supports free markets, lower taxes and tradition, within democratic norms.",
    detail:
      "Includes mainstream conservative and Christian-democratic parties. Accepts a welfare state but prefers it smaller.",
    source: cam("centre-right"),
  },
  {
    slug: "right-wing",
    term: "Right wing",
    group: "Spectrum",
    scale: 2,
    short: "Favours tradition, national identity, free enterprise and a smaller state.",
    detail:
      "In the UK usually associated with the Conservatives, Reform UK and others stressing order, sovereignty and lower taxes.",
    source: cam("right-wing"),
  },
  {
    slug: "far-right",
    term: "Far right",
    aka: "Radical right",
    group: "Spectrum",
    scale: 3,
    short:
      "Views well to the right of mainstream parties, often strongly nationalist and anti-immigration.",
    detail:
      "Commonly applied to groups stressing national or ethnic identity and opposing immigration or multiculturalism. The label is contested and is sometimes applied loosely in debate.",
    source: cam("far-right"),
  },
  {
    slug: "extreme-right",
    term: "Extreme right",
    group: "Spectrum",
    scale: 4,
    short: "The furthest-right positions, often rejecting democracy or equal rights.",
    detail:
      "Typically describes racial supremacist, fascist or violent groups that reject democratic processes.",
    source: cam("extreme-right"),
  },
  {
    slug: "authoritarian-libertarian",
    term: "Authoritarian vs libertarian axis",
    group: "Spectrum",
    short: "A second scale measuring how much control the state should have over individuals.",
    detail:
      "Used by tools such as political compass charts: authoritarian means more state control; libertarian means more personal freedom.",
    source: cam("authoritarian"),
  },
  {
    slug: "moderate",
    term: "Moderate",
    group: "Spectrum",
    short: "Someone whose views are not extreme.",
    detail: "Can be used on either side of the spectrum, e.g. a moderate conservative.",
    source: cam("moderate"),
  },
  {
    slug: "radical",
    term: "Radical",
    group: "Spectrum",
    short: "Wanting complete or far-reaching change.",
    detail: "Can describe people on the left or right; it does not by itself imply violence.",
    source: cam("radical"),
  },
  {
    slug: "extremism",
    term: "Extremism",
    group: "Spectrum",
    short: "Holding extreme views, especially ones that justify violence or reject democracy.",
    detail:
      "The UK government publishes its own definition of extremism (2024), focusing on ideologies based on violence, hatred or intolerance.",
    source: {
      label: "GOV.UK definition of extremism",
      url: "https://www.gov.uk/government/publications/new-definition-of-extremism-2024",
    },
  },
  // Ideologies
  {
    slug: "socialism",
    term: "Socialism",
    group: "Ideologies",
    short: "Belief that key industries and wealth should be owned or controlled by the community.",
    detail: "Ranges from democratic socialism (achieved by elections) to revolutionary forms.",
    source: brit("socialism"),
  },
  {
    slug: "communism",
    term: "Communism",
    group: "Ideologies",
    scale: -4,
    short: "Aims for a classless society with common ownership of property.",
    detail:
      "Based on Marx and Engels; in practice associated with one-party states such as the USSR and China.",
    source: brit("communism"),
  },
  {
    slug: "marxism",
    term: "Marxism",
    group: "Ideologies",
    short: "Ideas of Karl Marx, seeing history as a struggle between economic classes.",
    detail: "Influences communism, socialism and many academic theories.",
    source: brit("Marxism"),
  },
  {
    slug: "social-democracy",
    term: "Social democracy",
    group: "Ideologies",
    scale: -1,
    short: "Combines a market economy with a strong welfare state.",
    detail: "Common in Scandinavia and in Labour's traditions.",
    source: brit("social-democracy"),
  },
  {
    slug: "liberalism",
    term: "Liberalism",
    group: "Ideologies",
    short: "Stresses individual rights, freedom, the rule of law and limited government.",
    detail:
      "Classical liberalism favours free markets; modern (social) liberalism accepts more state action.",
    source: brit("liberalism"),
  },
  {
    slug: "conservatism",
    term: "Conservatism",
    group: "Ideologies",
    scale: 1,
    short: "Values tradition, stability and gradual change.",
    detail: "Associated with Edmund Burke; in the UK the Conservative Party.",
    source: brit("conservatism"),
  },
  {
    slug: "libertarianism",
    term: "Libertarianism",
    group: "Ideologies",
    short: "Maximum individual freedom and minimal government.",
    detail: "Can be right-leaning (free markets) or left-leaning (libertarian socialism).",
    source: brit("libertarianism-politics"),
  },
  {
    slug: "populism",
    term: "Populism",
    group: "Ideologies",
    short: "Politics presenting 'ordinary people' against an 'elite'.",
    detail: "Can be left-wing or right-wing.",
    source: brit("populism"),
  },
  {
    slug: "fascism",
    term: "Fascism",
    group: "Ideologies",
    scale: 4,
    short: "Authoritarian nationalism under a single leader, suppressing opposition.",
    detail: "Associated with Mussolini's Italy (1922–43).",
    source: brit("fascism"),
  },
  {
    slug: "nazism",
    term: "Nazism",
    aka: "National Socialism",
    group: "Ideologies",
    scale: 4,
    short: "Ideology of Hitler's Nazi Party, based on racial supremacy and antisemitism.",
    detail: "Led to the Holocaust and the Second World War.",
    source: brit("Nazism"),
  },
  {
    slug: "neo-nazism",
    term: "Neo-Nazism",
    group: "Ideologies",
    scale: 4,
    short: "Post-1945 movements seeking to revive Nazi ideas.",
    detail: "Several neo-Nazi groups are proscribed (banned) in the UK under terrorism law.",
    source: {
      label: "GOV.UK proscribed groups",
      url: "https://www.gov.uk/government/publications/proscribed-terror-groups-or-organisations--2",
    },
  },
  {
    slug: "anarchism",
    term: "Anarchism",
    group: "Ideologies",
    short: "Belief that society should exist without government or the state.",
    detail: "Most anarchist traditions are on the left.",
    source: brit("anarchism"),
  },
  {
    slug: "green-politics",
    term: "Green politics",
    group: "Ideologies",
    short: "Puts the environment, sustainability and climate at the centre of policy.",
    detail: "Represented in the UK by the Green parties.",
    source: brit("green-party"),
  },
  {
    slug: "capitalism",
    term: "Capitalism",
    group: "Ideologies",
    short: "Economic system based on private ownership and free markets.",
    detail: "Most modern economies mix capitalism with some state involvement.",
    source: brit("capitalism"),
  },
  {
    slug: "neoliberalism",
    term: "Neoliberalism",
    group: "Ideologies",
    short: "Favours free markets, deregulation, privatisation and lower public spending.",
    detail: "Often linked with Thatcher and Reagan in the 1980s.",
    source: brit("neoliberalism"),
  },
  {
    slug: "authoritarianism",
    term: "Authoritarianism",
    group: "Ideologies",
    short: "Strong central power with limited political freedoms.",
    detail: "Can exist on the left or right.",
    source: brit("authoritarianism"),
  },
  {
    slug: "totalitarianism",
    term: "Totalitarianism",
    group: "Ideologies",
    short: "A state that seeks to control every part of public and private life.",
    detail: "Examples include Nazi Germany and Stalin's USSR.",
    source: brit("totalitarianism"),
  },
  {
    slug: "progressivism",
    term: "Progressivism",
    aka: "Progressive",
    group: "Ideologies",
    short: "Support for social reform and change.",
    detail: "Today usually associated with the left.",
    source: cam("progressive"),
  },
  {
    slug: "traditionalism",
    term: "Traditionalism",
    group: "Ideologies",
    short: "Preference for established customs, religion and institutions.",
    detail: "Often part of conservative thought.",
    source: cam("traditionalism"),
  },
  {
    slug: "woke",
    term: "Woke",
    group: "Ideologies",
    short: "Originally: alert to injustice, especially racism. Now often used critically.",
    detail:
      "Supporters use it for awareness of discrimination; critics use it for what they see as excessive identity politics.",
    source: cam("woke"),
  },
  {
    slug: "identity-politics",
    term: "Identity politics",
    group: "Ideologies",
    short: "Politics organised around shared identity such as race, religion, sex or nationality.",
    detail: "Used across the spectrum.",
    source: cam("identity-politics"),
  },
  {
    slug: "dei",
    term: "DEI",
    aka: "Diversity, Equity and Inclusion",
    group: "Ideologies",
    short: "Policies aimed at representing and including different groups in organisations.",
    detail:
      "Supporters see it as fairness; critics argue some practices conflict with merit or equal treatment law.",
    source: cam("diversity"),
  },
  // Nationalism & identity
  {
    slug: "nationalism",
    term: "Nationalism",
    group: "Nationalism & identity",
    short: "Belief that a nation should govern itself and its interests come first.",
    detail: "Takes civic or ethnic forms.",
    source: brit("nationalism"),
  },
  {
    slug: "civic-nationalism",
    term: "Civic nationalism",
    aka: "Civ-Nat",
    group: "Nationalism & identity",
    scale: 2,
    short:
      "Nationhood based on shared citizenship, laws and values — open to anyone who joins and accepts them.",
    detail:
      "Membership comes from belonging to the political community rather than ancestry. 'Civ-Nat' is shorthand used online, sometimes critically by ethnic nationalists.",
    source: brit("nationalism"),
  },
  {
    slug: "ethnic-nationalism",
    term: "Ethnic nationalism",
    aka: "Ethno-Nat, ethnonationalism",
    group: "Nationalism & identity",
    scale: 3,
    short: "Nationhood based on shared ancestry, ethnicity, language or culture.",
    detail:
      "Membership is seen as inherited rather than chosen. Some forms exclude people of other ethnicities from full belonging.",
    source: cam("ethnonationalism"),
  },
  {
    slug: "white-nationalism",
    term: "White nationalism",
    group: "Nationalism & identity",
    scale: 4,
    short: "Belief that white people should have their own nation or political dominance.",
    detail: "Generally treated as extreme-right and closely related to racial supremacist ideas.",
    source: cam("white-nationalism"),
  },
  {
    slug: "patriotism",
    term: "Patriotism",
    group: "Nationalism & identity",
    short: "Love of and loyalty to one's country.",
    detail: "Usually distinguished from nationalism as not implying superiority over others.",
    source: cam("patriotism"),
  },
  {
    slug: "unionism",
    term: "Unionism",
    group: "Nationalism & identity",
    short: "Support for keeping the UK together (England, Scotland, Wales, Northern Ireland).",
    detail: "Especially used in Northern Ireland and Scotland.",
    source: cam("unionist"),
  },
  {
    slug: "separatism",
    term: "Separatism",
    aka: "Independence movement",
    group: "Nationalism & identity",
    short: "Seeking independence for a region from a larger state.",
    detail: "E.g. Scottish independence or Irish republicanism.",
    source: cam("separatism"),
  },
  {
    slug: "republicanism",
    term: "Republicanism",
    group: "Nationalism & identity",
    short:
      "In the UK: support for replacing the monarchy with an elected head of state. In Northern Ireland: support for a united Ireland.",
    detail: "Meaning depends on context.",
    source: cam("republican"),
  },
  {
    slug: "loyalism",
    term: "Loyalism",
    group: "Nationalism & identity",
    short: "In Northern Ireland: strong loyalty to the British Crown and the Union.",
    detail: "Related to unionism.",
    source: cam("loyalist"),
  },
  {
    slug: "sovereignty",
    term: "Sovereignty",
    aka: "Sovereigntism",
    group: "Nationalism & identity",
    short: "A nation's full power to govern itself without outside control.",
    detail: "Central to the Brexit debate.",
    source: cam("sovereignty"),
  },
  {
    slug: "globalism",
    term: "Globalism",
    group: "Nationalism & identity",
    short:
      "Policies or views that place the world or international institutions ahead of national interest.",
    detail: "Often used critically by nationalists; supporters prefer 'internationalism'.",
    source: cam("globalism"),
  },
  {
    slug: "internationalism",
    term: "Internationalism",
    group: "Nationalism & identity",
    short: "Support for cooperation between nations.",
    detail: "Associated with bodies like the UN.",
    source: cam("internationalism"),
  },
  {
    slug: "euroscepticism",
    term: "Euroscepticism",
    group: "Nationalism & identity",
    short: "Opposition to or doubt about the European Union.",
    detail: "Led in the UK to the 2016 Brexit referendum.",
    source: cam("eurosceptic"),
  },
  {
    slug: "brexit",
    term: "Brexit",
    group: "Nationalism & identity",
    short: "The UK's departure from the EU, completed 31 January 2020.",
    detail: "Decided in the 2016 referendum (52% Leave, 48% Remain).",
    source: cam("brexit"),
  },
  {
    slug: "nativism",
    term: "Nativism",
    group: "Nationalism & identity",
    short: "Favouring existing inhabitants over immigrants.",
    detail: "Often linked with restrictive immigration views.",
    source: cam("nativism"),
  },
  {
    slug: "remigration",
    term: "Remigration",
    group: "Nationalism & identity",
    scale: 3,
    short: "Proposal for migrants (sometimes their descendants) to return to countries of origin.",
    detail: "Ranges from voluntary return schemes to forced removal. Strongly contested.",
    source: cam("remigration"),
  },
  {
    slug: "great-replacement",
    term: "Great Replacement theory",
    group: "Nationalism & identity",
    scale: 4,
    short:
      "A conspiracy theory that elites are deliberately replacing native populations with immigrants.",
    detail:
      "Distinct from debate about immigration levels. Governments and researchers classify it as a conspiracy theory.",
    source: brit("great-replacement"),
  },
  // Ethnicity & society
  {
    slug: "ethnicity",
    term: "Ethnicity",
    group: "Ethnicity & society",
    short: "A group sharing culture, ancestry, language or traditions.",
    detail: "In UK statistics, people choose their own ethnic group.",
    source: ons,
  },
  {
    slug: "race",
    term: "Race",
    group: "Ethnicity & society",
    short: "Grouping people by physical traits such as skin colour.",
    detail: "A protected characteristic under the Equality Act 2010.",
    source: {
      label: "Equality and Human Rights Commission",
      url: "https://www.equalityhumanrights.com/equality/equality-act-2010/protected-characteristics",
    },
  },
  {
    slug: "ons-ethnic-groups",
    term: "ONS ethnic groups",
    group: "Ethnicity & society",
    short:
      "The five high-level groups used in official UK statistics: Asian, Black, Mixed, White, Other.",
    detail:
      "Each splits into 19 detailed groups in the census, e.g. White British, Indian, Black Caribbean.",
    source: ons,
  },
  {
    slug: "bame",
    term: "BAME",
    aka: "Black, Asian and Minority Ethnic",
    group: "Ethnicity & society",
    short: "Collective term for non-white ethnic groups.",
    detail:
      "The UK government stopped recommending it in 2021 in favour of naming specific groups.",
    source: ons,
  },
  {
    slug: "indigenous",
    term: "Indigenous / native",
    group: "Ethnicity & society",
    short: "The original or long-established people of a place.",
    detail: "In British debate sometimes used for White British people; usage is contested.",
    source: cam("indigenous"),
  },
  {
    slug: "multiculturalism",
    term: "Multiculturalism",
    group: "Ethnicity & society",
    short: "Many cultures existing side by side, each keeping its identity.",
    detail: "Supporters see diversity as strength; critics argue it can hinder shared identity.",
    source: cam("multiculturalism"),
  },
  {
    slug: "integration",
    term: "Integration",
    group: "Ethnicity & society",
    short: "Newcomers taking part fully in society while keeping some of their own culture.",
    detail: "The government's integration strategy focuses on language, jobs and mixing.",
    source: cam("integration"),
  },
  {
    slug: "assimilation",
    term: "Assimilation",
    group: "Ethnicity & society",
    short: "Newcomers adopting the host country's culture fully.",
    detail: "Often contrasted with multiculturalism.",
    source: cam("assimilation"),
  },
  {
    slug: "racism",
    term: "Racism",
    group: "Ethnicity & society",
    short: "Unfair treatment or hostility towards people because of their race.",
    detail: "Illegal discrimination is covered by the Equality Act 2010.",
    source: cam("racism"),
  },
  {
    slug: "xenophobia",
    term: "Xenophobia",
    group: "Ethnicity & society",
    short: "Fear or dislike of people from other countries.",
    detail: "",
    source: cam("xenophobia"),
  },
  {
    slug: "antisemitism",
    term: "Antisemitism",
    group: "Ethnicity & society",
    short: "Hostility or prejudice against Jewish people.",
    detail: "The UK government adopted the IHRA working definition in 2016.",
    source: cam("antisemitism"),
  },
  {
    slug: "islamophobia",
    term: "Islamophobia / anti-Muslim hatred",
    group: "Ethnicity & society",
    short: "Prejudice or hostility towards Muslims or Islam.",
    detail: "There is no single legal UK definition; the government consulted on one in 2025.",
    source: cam("islamophobia"),
  },
  {
    slug: "islamism",
    term: "Islamism",
    group: "Ethnicity & society",
    short: "Political movement seeking government according to Islamic law.",
    detail: "Distinct from Islam the religion. Violent forms are called jihadism.",
    source: brit("Islamism"),
  },
  {
    slug: "sectarianism",
    term: "Sectarianism",
    group: "Ethnicity & society",
    short: "Conflict or prejudice between religious groups or denominations.",
    detail: "E.g. Catholic/Protestant tensions in Northern Ireland and Scotland.",
    source: cam("sectarianism"),
  },
  {
    slug: "asylum-seeker",
    term: "Asylum seeker",
    group: "Ethnicity & society",
    short: "Someone who has asked for protection as a refugee and is awaiting a decision.",
    detail: "Once granted, they become a refugee.",
    source: {
      label: "GOV.UK immigration statistics",
      url: "https://www.gov.uk/government/collections/immigration-statistics-quarterly-release",
    },
  },
  {
    slug: "refugee",
    term: "Refugee",
    group: "Ethnicity & society",
    short: "Someone recognised as fleeing persecution under the 1951 Refugee Convention.",
    detail: "",
    source: { label: "UNHCR", url: "https://www.unhcr.org/what-refugee" },
  },
  {
    slug: "illegal-migrant",
    term: "Irregular / illegal migrant",
    group: "Ethnicity & society",
    short: "Someone who enters or stays in a country without legal permission.",
    detail: "The Home Office uses 'irregular migration', e.g. small boat arrivals.",
    source: {
      label: "GOV.UK irregular migration statistics",
      url: "https://www.gov.uk/government/statistical-data-sets/irregular-migration-detailed-dataset-and-summary-tables",
    },
  },
  {
    slug: "net-migration",
    term: "Net migration",
    group: "Ethnicity & society",
    short: "People arriving to live minus people leaving.",
    detail: "Published by the ONS twice a year.",
    source: {
      label: "ONS",
      url: "https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/internationalmigration",
    },
  },
  // UK politics
  {
    slug: "mp",
    term: "MP",
    aka: "Member of Parliament",
    group: "UK politics & abbreviations",
    short: "Elected representative in the House of Commons; there are 650.",
    detail: "",
    source: parl("mp"),
  },
  {
    slug: "pm",
    term: "PM",
    aka: "Prime Minister",
    group: "UK politics & abbreviations",
    short: "Head of the UK government, usually the leader of the largest party in the Commons.",
    detail: "",
    source: parl("prime-minister"),
  },
  {
    slug: "pmqs",
    term: "PMQs",
    aka: "Prime Minister's Questions",
    group: "UK politics & abbreviations",
    short: "Weekly session where MPs question the Prime Minister, Wednesdays at noon.",
    detail: "",
    source: parl("prime-ministers-questions"),
  },
  {
    slug: "msp-ms-mla",
    term: "MSP / MS / MLA",
    group: "UK politics & abbreviations",
    short: "Members of the Scottish Parliament, Welsh Senedd and Northern Ireland Assembly.",
    detail: "",
    source: parl("devolution"),
  },
  {
    slug: "devolution",
    term: "Devolution",
    group: "UK politics & abbreviations",
    short: "Transfer of powers from Westminster to Scotland, Wales and Northern Ireland.",
    detail: "",
    source: parl("devolution"),
  },
  {
    slug: "house-of-lords",
    term: "House of Lords",
    group: "UK politics & abbreviations",
    short: "The unelected second chamber that reviews laws.",
    detail: "",
    source: parl("house-of-lords"),
  },
  {
    slug: "whip",
    term: "Whip",
    group: "UK politics & abbreviations",
    short: "Party official who makes sure MPs vote with the party; also the instruction itself.",
    detail: "Losing the whip means being suspended from the party in Parliament.",
    source: parl("whips"),
  },
  {
    slug: "fptp",
    term: "FPTP",
    aka: "First past the post",
    group: "UK politics & abbreviations",
    short: "Voting system where the candidate with the most votes in each seat wins.",
    detail: "Used for UK general elections.",
    source: { label: "Electoral Commission", url: "https://www.electoralcommission.org.uk/" },
  },
  {
    slug: "pr",
    term: "PR",
    aka: "Proportional representation",
    group: "UK politics & abbreviations",
    short: "Voting systems where seats match each party's share of votes.",
    detail: "Used in Scotland, Wales and Northern Ireland elections in mixed forms.",
    source: cam("proportional-representation"),
  },
  {
    slug: "hung-parliament",
    term: "Hung parliament",
    group: "UK politics & abbreviations",
    short: "When no party has a majority in the Commons.",
    detail: "",
    source: parl("hung-parliament"),
  },
  {
    slug: "coalition",
    term: "Coalition",
    group: "UK politics & abbreviations",
    short: "Two or more parties governing together.",
    detail: "E.g. Conservative–Liberal Democrat 2010–15.",
    source: cam("coalition"),
  },
  {
    slug: "manifesto",
    term: "Manifesto",
    group: "UK politics & abbreviations",
    short: "A party's published promises before an election.",
    detail: "",
    source: cam("manifesto"),
  },
  {
    slug: "white-paper",
    term: "White paper / Green paper",
    group: "UK politics & abbreviations",
    short: "Government documents: green papers consult, white papers set out firm plans.",
    detail: "",
    source: parl("white-papers"),
  },
  {
    slug: "bill-act",
    term: "Bill / Act",
    group: "UK politics & abbreviations",
    short: "A bill is a proposed law; once passed and given Royal Assent it becomes an Act.",
    detail: "",
    source: parl("bill"),
  },
  {
    slug: "by-election",
    term: "By-election",
    group: "UK politics & abbreviations",
    short: "An election in one seat between general elections.",
    detail: "",
    source: parl("by-election"),
  },
  {
    slug: "snp-dup",
    term: "SNP / DUP / SDLP",
    group: "UK politics & abbreviations",
    short:
      "Scottish National Party; Democratic Unionist Party; Social Democratic and Labour Party.",
    detail: "Main parties in Scotland and Northern Ireland.",
    source: {
      label: "Electoral Commission register",
      url: "https://search.electoralcommission.org.uk/",
    },
  },
  {
    slug: "spad",
    term: "SpAd",
    aka: "Special adviser",
    group: "UK politics & abbreviations",
    short: "Politically appointed adviser to a minister.",
    detail: "",
    source: {
      label: "GOV.UK",
      url: "https://www.gov.uk/government/publications/special-advisers-code-of-conduct",
    },
  },
  {
    slug: "ngo",
    term: "NGO",
    aka: "Non-governmental organisation",
    group: "UK politics & abbreviations",
    short: "A charity or group independent of government.",
    detail: "",
    source: cam("ngo"),
  },
  {
    slug: "quango",
    term: "Quango",
    group: "UK politics & abbreviations",
    short: "A publicly funded body operating at arm's length from ministers.",
    detail: "",
    source: cam("quango"),
  },
  {
    slug: "echr",
    term: "ECHR",
    aka: "European Convention on Human Rights",
    group: "UK politics & abbreviations",
    short:
      "Human rights treaty of the Council of Europe (not the EU), enforced by the Strasbourg court.",
    detail: "",
    source: {
      label: "Council of Europe",
      url: "https://www.coe.int/en/web/human-rights-convention",
    },
  },
];

export const findTerm = (slug: string) => GLOSSARY.find((t) => t.slug === slug);
export function searchGlossary(q: string, group?: string): GlossaryTerm[] {
  const n = q.trim().toLowerCase();
  return GLOSSARY.filter(
    (t) =>
      (!group || t.group === group) &&
      (!n || `${t.term} ${t.aka ?? ""} ${t.short}`.toLowerCase().includes(n)),
  ).sort((a, b) => a.term.localeCompare(b.term));
}
