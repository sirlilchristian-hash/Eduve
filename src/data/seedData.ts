import {
  AreaButton,
  CampaignEvent,
  DuvetProduct,
  EventTypeOption,
  KisiiNewsItem,
  VillageOption,
  WARDS,
} from '../types';

export const HERO_RALLY_IMAGE = '/src/assets/images/hero_eduve_rally_1796992321998.jpg';
export const COMMUNITY_AID_IMAGE = '/src/assets/images/community_aid_relief_1796992325954.jpg';

export const INITIAL_VILLAGES: VillageOption[] = WARDS.map((name, idx) => ({
  id: `vil-${idx}`,
  name,
  order: idx,
  active: true,
}));

export const INITIAL_EVENT_TYPES: EventTypeOption[] = [
  { id: 'et-duvet-drive', name: 'Duvet Giving', legacyKey: 'Duvet Drive', order: 0, active: true },
  { id: 'et-town-hall', name: 'Public Meeting', legacyKey: 'Town Hall', order: 1, active: true },
  { id: 'et-ward-baraza', name: 'Open Baraza', legacyKey: 'Ward Baraza', order: 2, active: true },
  { id: 'et-youth-forum', name: 'Youth Work Day', legacyKey: 'Youth Forum', order: 3, active: true },
];

export const INITIAL_AREA_BUTTONS: AreaButton[] = [
  { id: 'area-all', label: 'All Areas', filterValue: 'All Areas', order: 0, active: true },
  { id: 'area-gusii-stadium', label: 'Gusii Stadium Grounds', filterValue: 'Gusii Stadium Grounds', order: 1, active: true },
  { id: 'area-keumbu', label: 'Keumbu Market Square', filterValue: 'Keumbu Market Square', order: 2, active: true },
  { id: 'area-suneka', label: 'Suneka Social Hall', filterValue: 'Suneka Social Hall', order: 3, active: true },
  { id: 'area-masimba', label: 'Masimba Primary Grounds', filterValue: 'Masimba Primary Grounds', order: 4, active: true },
  { id: 'area-ogembo', label: 'Ogembo Civic Park', filterValue: 'Ogembo Civic Park', order: 5, active: true },
  { id: 'area-marani', label: 'Marani Sub-County Yard', filterValue: 'Marani Sub-County Yard', order: 6, active: true },
];

export const INITIAL_EVENTS: CampaignEvent[] = [
  {
    id: 'evt-gusii-warmth-launch',
    title: 'Kisii Stadium Community Meeting & Duvet Giving',
    category: 'Duvet Drive',
    ward: 'Kisii Central',
    venue: 'Gusii Stadium Grounds',
    eventDateIso: '2026-12-19',
    timeLabel: '09:30 AM',
    summary:
      'Hon. Anthony Ndege Machoka, Bokimonge Ward 2027 MCA Aspirant, meets local elders and volunteers to hand out 450 warm duvets to older residents and share updates on local ward projects.',
    duvetAllocation: 450,
    status: 'upcoming',
    imageUrl: '/src/assets/images/hero_eduve_rally_1796992321998.jpg',
    showImage: true,
  },
  {
    id: 'evt-keumbu-baraza',
    title: 'Keumbu Market Open Meeting & Help Desk',
    category: 'Ward Baraza',
    ward: 'Keumbu',
    venue: 'Keumbu Market Square',
    eventDateIso: '2026-12-22',
    timeLabel: '10:00 AM',
    summary:
      'Open community conversation on local roads, school bursaries, and checking applications from families who need free duvets.',
    duvetAllocation: 280,
    status: 'upcoming',
    imageUrl: '/src/assets/images/community_aid_relief_1796992325954.jpg',
    showImage: true,
  },
  {
    id: 'evt-suneka-youth-forum',
    title: 'Suneka Youth Sewing & Community Work Day',
    category: 'Youth Forum',
    ward: 'Suneka / Bonchari',
    venue: 'Suneka Social Hall',
    eventDateIso: '2026-12-27',
    timeLabel: '02:00 PM',
    summary:
      'Supporting local tailors and youth groups making warm quilted duvets and welcoming new volunteers to help deliver aid.',
    duvetAllocation: 200,
    status: 'upcoming',
    imageUrl: '/src/assets/images/duvet_savanna_cotton_1796992324655.jpg',
    showImage: true,
  },
  {
    id: 'evt-masimba-relief',
    title: 'Masimba Cold-Weather Home Duvet Delivery',
    category: 'Duvet Drive',
    ward: 'Masimba',
    venue: 'Masimba Primary Grounds',
    eventDateIso: '2027-01-04',
    timeLabel: '09:00 AM',
    summary:
      'Bringing warm heavy duvets to families in cold highland villages and homes affected by heavy rain, verified with local elders.',
    duvetAllocation: 360,
    status: 'upcoming',
    imageUrl: '/src/assets/images/duvet_highland_thermal_1796992324093.jpg',
    showImage: true,
  },
  {
    id: 'evt-ogembo-townhall',
    title: 'Ogembo Public Meeting & School Support Day',
    category: 'Town Hall',
    ward: 'Ogembo / Bomachoge',
    venue: 'Ogembo Civic Park',
    eventDateIso: '2027-01-09',
    timeLabel: '11:00 AM',
    summary:
      'Public meeting to agree on local priorities, secondary school fee support, and warm bedding for children raised by grandparents.',
    duvetAllocation: 240,
    status: 'upcoming',
    imageUrl: '/src/assets/images/duvet_crimson_royal_1796992322016.jpg',
    showImage: true,
  },
  {
    id: 'evt-marani-drive',
    title: 'Marani Door-to-Door Family Warmth Visit',
    category: 'Duvet Drive',
    ward: 'Marani',
    venue: 'Marani Sub-County Yard',
    eventDateIso: '2027-01-15',
    timeLabel: '10:30 AM',
    summary:
      'Volunteers and community health workers visiting homes across Marani to hand-deliver thick duvets to new mothers and seniors.',
    duvetAllocation: 320,
    status: 'upcoming',
    imageUrl: '/src/assets/images/duvet_cloud_white_1796992322957.jpg',
    showImage: true,
  },
];

export const DUVET_CATALOG: DuvetProduct[] = [
  {
    id: 'duvet-crimson-royal',
    name: 'Crimson Royal Soft Duvet',
    subtitle: 'Plush red and white stitched duvet for everyday family comfort',
    category: 'All-Season',
    sizeLabel: '6×6 King',
    togRating: 'Extra Warm',
    priceKes: 6800,
    stockCount: 42,
    imageUrl: '/src/assets/images/duvet_crimson_royal_1796992322016.jpg',
    showImage: true,
    swatchColors: ['#B91C1C', '#F8FAFC'],
    fabricNote: 'Soft smooth outer fabric · Evenly stitched filling',
    communityMatch: true,
  },
  {
    id: 'duvet-cloud-hotelier',
    name: 'Cloud White Hotel Duvet',
    subtitle: 'Crisp pure white, allergy-friendly soft bed duvet',
    category: 'All-Season',
    sizeLabel: '6×6 King',
    togRating: 'All-Weather',
    priceKes: 5900,
    stockCount: 65,
    imageUrl: '/src/assets/images/duvet_cloud_white_1796992322957.jpg',
    showImage: true,
    swatchColors: ['#FFFFFF', '#E2E8F0'],
    fabricNote: '100% cotton outer cover · Breathable light fill',
    communityMatch: false,
  },
  {
    id: 'duvet-highland-thermal',
    name: 'Highland Heavy Black Duvet',
    subtitle: 'Thick cold-night duvet made for chilly Kisii evenings',
    category: 'Thermal Heavy',
    sizeLabel: '6×6 King',
    togRating: 'Heavy Winter',
    priceKes: 7400,
    stockCount: 29,
    imageUrl: '/src/assets/images/duvet_highland_thermal_1796992324093.jpg',
    showImage: true,
    swatchColors: ['#18181B', '#52525B'],
    fabricNote: 'Extra-thick warm filling · Strong edge stitching',
    communityMatch: true,
  },
  {
    id: 'duvet-savanna-organic',
    name: 'Savanna Natural Cotton Set',
    subtitle: 'Cool breathable cotton duvet with red trim and 2 pillowcases',
    category: 'Organic Cotton',
    sizeLabel: '5×6 Queen',
    togRating: 'Light & Soft',
    priceKes: 5400,
    stockCount: 38,
    imageUrl: '/src/assets/images/duvet_savanna_cotton_1796992324655.jpg',
    showImage: true,
    swatchColors: ['#E7E0D3', '#991B1B'],
    fabricNote: 'Natural Kenyan cotton · Comes with 2 pillowcases',
    communityMatch: false,
  },
];

export const IMPACT_METRICS = [
  { label: 'Duvets Given Out', value: '14,820', detail: 'Across 9 local wards' },
  { label: 'Families Helped', value: '4,390', detail: 'Checked by local elders' },
  { label: 'Phone Subscribers', value: '18,450', detail: 'Getting free event texts' },
  { label: 'Upcoming Meetings', value: '6', detail: 'Dec 2026 – Jan 2027' },
];

export const INITIAL_KISII_NEWS: KisiiNewsItem[] = [
  {
    id: 'news-kisii-roads-upgrade',
    title: 'Kisii County Launches Sh1.2 Billion Feeder Roads Upgrade Across 9 Sub-Counties',
    category: 'Development',
    sourceLabel: 'Gusii News Wire · 2h ago',
    timeAgoText: '2 hours ago',
    imageUrl: '/src/assets/images/hero_eduve_rally_1796992321998.jpg',
    summary:
      'County engineers commission heavy road equipment targeting agricultural feeder routes connecting Keumbu, Masimba, and Suneka trading centres.',
    content:
      'Transport infrastructure across Bokimonge Ward and wider Kisii County received a major boost this week following the official rollout of an intensive road improvement program. Hon. Anthony Ndege Machoka (Bokimonge Ward 2027 MCA Aspirant) joined senior road engineers and community elders to inspect grader works across key feeder routes.\n\nThe project prioritizes vital farm-to-market corridors that have historically been disrupted during seasonal rains. Fresh murram surfacing, reinforced culverts, and cleared drainage ditches will allow smallholder tea growers and green grocers to transport produce to urban aggregation points without transport delays.\n\nLocal elders and ward road oversight committees have been empowered to monitor contractor delivery schedules on a weekly basis.',
    featured: true,
    likeCount: 64,
    externalLinks: [
      { label: 'Kisii County Government Portal', url: 'https://kisii.go.ke' },
      { label: 'Kenya Rural Roads Authority (KeRRA)', url: 'https://www.kerra.go.ke' },
      { label: 'Daily Nation Regional Coverage', url: 'https://nation.africa' },
    ],
  },
  {
    id: 'news-bursary-disbursement',
    title: 'Constituency Bursary Committee Releases KES 45 Million for Secondary & TVET Students',
    category: 'Education & Bursary',
    sourceLabel: 'Constituency Gazette · 4h ago',
    timeAgoText: '4 hours ago',
    imageUrl: '/src/assets/images/community_aid_relief_1796992325954.jpg',
    summary:
      'Vetting completed across all ward offices with over 3,200 vulnerable secondary and vocational students receiving direct tuition cheques.',
    content:
      'More than 3,200 deserving learners across Kisii constituencies have received tuition assistance following the disbursement of KES 45 million in CDF and philanthropic bursaries.\n\nThe transparent vetting process was conducted in open public barazas under the supervision of village elders and faith leaders. Special priority quotas were allocated to total orphans, children from single-parent households, and students pursuing vocational courses in plumbing, electrical engineering, and garment making at local vocational centers.\n\nParents can verify recipient lists at their respective ward administrative offices.',
    featured: false,
    likeCount: 41,
    externalLinks: [
      { label: 'Ministry of Education Kenya', url: 'https://education.go.ke' },
      { label: 'Kenya Universities & Colleges Placement', url: 'https://kuccps.net' },
    ],
  },
  {
    id: 'news-night-temperatures-drop',
    title: 'Highland Night Temperatures Dip to 12°C: Health Officials Commend Eduve Community Duvet Aid',
    category: 'Community',
    sourceLabel: 'Kisii Health Monitor · 6h ago',
    timeAgoText: '6 hours ago',
    imageUrl: '/src/assets/images/duvet_highland_thermal_1796992324093.jpg',
    summary:
      'Sub-county clinical officers record a drop in cold-weather respiratory infections as 14,000+ heavy duvets reach vulnerable rural families.',
    content:
      'With highland temperatures dipping to 12°C during overnight hours, public health officers in Masimba and Bonchari have praised civic warmth initiatives for protecting elderly residents and young children from severe chest complications.\n\nClinical officers reported that timely distribution of heavy thermal bedding through the Eduve civic initiative has provided vital insulation in timber and earthen rural homes. Community health promoters continue conducting house-to-house wellness checks while assisting bedridden elders with warm duvets.',
    featured: false,
    likeCount: 35,
    externalLinks: [
      { label: 'Kenya Meteorological Department', url: 'https://meteo.go.ke' },
      { label: 'Ministry of Health Kenya', url: 'https://health.go.ke' },
    ],
  },
  {
    id: 'news-banana-avocado-hub',
    title: 'Suneka & Ogembo Banana & Avocado Value-Addition Aggregation Center Opens',
    category: 'Agriculture & Trade',
    sourceLabel: 'Gusii Farmers Daily · 8h ago',
    timeAgoText: '8 hours ago',
    imageUrl: '/src/assets/images/duvet_savanna_cotton_1796992324655.jpg',
    summary:
      'New cold-storage hub enables smallholder farmers to grade, package, and ship fresh fruit directly to national and export markets.',
    content:
      'Local farmers in Suneka and Ogembo are celebrating the completion of a modern fruit aggregation facility equipped with cold storage chambers and solar dryers.\n\nThe hub eliminates reliance on predatory brokers who previously underpaid farmers for raw bananas during harvest peaks. Co-op members will now access weighing scales, quality certification, and direct purchase contracts with regional food processors.',
    featured: false,
    likeCount: 28,
    externalLinks: [
      { label: 'Agriculture and Food Authority', url: 'https://afa.go.ke' },
      { label: 'Kenya National Farmers Federation', url: 'https://kenaff.org' },
    ],
  },
  {
    id: 'news-youth-coop-bill',
    title: 'County Assembly Passes Accelerated Youth Cooperative Empowerment Legislation',
    category: 'County Assembly',
    sourceLabel: 'Citizen Digital News · 12h ago',
    timeAgoText: '12 hours ago',
    imageUrl: '/src/assets/images/duvet_crimson_royal_1796992322016.jpg',
    summary:
      'Unanimous floor vote establishes ward-level revolving credit funds and waives commercial licensing fees for youth textile and craft enterprises.',
    content:
      'The Kisii County Assembly has unanimously passed the Youth Cooperative Revitalization Bill, opening new business opportunities for thousands of young artisans, digital workers, and tailors.\n\nThe law creates a revolving micro-grant program administered through ward cooperative committees. Youth collectives engaged in textile production, including quilting and uniform tailoring, will enjoy single business permit waivers for their initial two years of operation.',
    featured: false,
    likeCount: 22,
    externalLinks: [
      { label: 'Kisii County Assembly Official', url: 'https://kisiiassembly.go.ke' },
      { label: 'Kenya Law Reporting Portal', url: 'https://kenyalaw.org' },
    ],
  },
  {
    id: 'news-civic-integrity-drive',
    title: 'Ward Elders Across Nyaribari Chache Complete On-Site Integrity Verification for Family Aid',
    category: 'Civic Outreach',
    sourceLabel: 'Eduve Civic Desk · 1d ago',
    timeAgoText: '1 day ago',
    imageUrl: '/src/assets/images/duvet_cloud_white_1796992322957.jpg',
    summary:
      'Door-to-door validation ensures only genuine needy households receive free warmth relief without favoritism or bureaucratic delay.',
    content:
      'In line with the strict integrity standards established by Hon. Anthony Ndege Machoka, Bokimonge Ward 2027 MCA Aspirant, ward elders and volunteer coordinators completed home inspections across 32 villages in Bokimonge and Nyaribari Chache.\n\nEvery application was verified against national identity cards, family composition records, and village elder confirmations. Applications that did not meet the transparent threshold were declined, guaranteeing that every duvet contributed by supporters reaches a family in authentic need.',
    featured: false,
    likeCount: 49,
    externalLinks: [
      { label: 'Huduma Kenya Civic Services', url: 'https://hudumakenya.go.ke' },
      { label: 'National Council for Persons with Disabilities', url: 'https://ncpwd.go.ke' },
    ],
  },
];
