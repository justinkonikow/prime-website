const COMMERCIAL_PHOTO = {
  image: '/images/homepage/asset-commercial.jpg',
  imageAlt: 'Commercial property photographed by PRIME Media',
};
const LONDON_PHOTO = {
  image: '/images/areas/area-london.jpg',
  imageAlt: 'Downtown London streetscape photographed by PRIME Media',
};
const NEW_HOME_PHOTO = {
  image: '/images/homepage/asset-new-development.jpg',
  imageAlt: 'New-build model home photographed by PRIME Media',
};
const WATER_PHOTO = {
  image: '/images/areas/area-waterfront.jpg',
  imageAlt: 'Lake Huron shoreline at sunset photographed by PRIME Media',
};
const BEND_PHOTO = {
  image: '/images/areas/area-grand-bend.jpg',
  imageAlt: 'Grand Bend beach and pier at sunset photographed by PRIME Media',
};
const STANLEY_PHOTO = {
  image: '/images/areas/area-port-stanley.jpg',
  imageAlt: 'Port Stanley Main Beach photographed by PRIME Media',
};
const LAND_PHOTO = {
  image: '/images/homepage/asset-farms.jpg',
  imageAlt: 'Aerial view of rural acreage photographed by PRIME Media',
};
const ESTATE_PHOTO = {
  image: '/images/areas/sellers-hero.jpg',
  imageAlt: 'Woodland estate home photographed by PRIME Media',
};

function page(spec) {
  return spec;
}

export const LEAD_PAGES = [
  page({
    path: '/commercial/buy/',
    kicker: 'Commercial',
    title: 'Buy commercial property in Southwestern Ontario',
    lede: 'A commercial purchase starts with the use, the income, and the location, not a residential checklist. PRIME helps buyers compare retail, office, industrial, and investment property across London and the surrounding counties.',
    ...COMMERCIAL_PHOTO,
    assetClass: 'commercial',
    area: 'London',
    formHeading: 'Talk with a commercial buyer specialist',
    sections: [
      { heading: 'Start with the use', body: 'Tell us whether the property must operate as a business location, an investment, or a site for a future build. Zoning, access, parking, and servicing decide whether a building can do the work you need.' },
      { heading: 'Read the income and the costs', body: 'Leases, vacancies, operating costs, and capital items belong in the same conversation as the asking price. A specialist walks through what is known and what still needs a lawyer, lender, or inspector.' },
      { heading: 'Keep the search local', body: 'London, Middlesex, the Lake Huron corridor, and the Highway 401 and 402 routes each draw a different tenant and buyer pool. We narrow the search to the area and asset class that match the plan.' },
    ],
    faqs: [
      { q: 'Can PRIME help with an off-market commercial purchase?', a: 'Yes. Share the use, the area, and the size you need. Some commercial opportunities are discussed privately before they reach a public listing.' },
      { q: 'Do I need financing lined up first?', a: 'A lender conversation early saves time. PRIME can discuss the property questions while you confirm what a lender will review.' },
    ],
    links: [
      { href: '/commercial/', label: 'Commercial overview' },
      { href: '/commercial/leasing/', label: 'Leasing' },
      { href: '/investing/', label: 'Investment property' },
    ],
  }),
  page({
    path: '/commercial/leasing/',
    kicker: 'Commercial',
    title: 'Lease commercial space with a clear brief',
    lede: 'Leasing is a search for the right space, term, and occupancy cost. PRIME works with tenants and landlords across Southwestern Ontario so the shortlist matches how the space will actually be used.',
    ...COMMERCIAL_PHOTO,
    assetClass: 'commercial',
    area: 'London',
    formHeading: 'Ask about commercial leasing',
    sections: [
      { heading: 'Write the brief before the tour', body: 'Size, ceiling height, loading, parking, signage, and the hours you operate all change which spaces belong on the list. A short brief keeps the search from wandering.' },
      { heading: 'Compare the full occupancy cost', body: 'Base rent is only one line. Additional rent, utilities, and the condition of the space at the start of the term matter just as much when you compare two options.' },
      { heading: 'Landlords need the same clarity', body: 'If you have space to lease, the use, the term, and the tenant profile shape the outreach. PRIME prepares that story with the same care used for a sale.' },
    ],
    faqs: [
      { q: 'Can you help both tenants and landlords?', a: 'Yes. Tell us which side of the lease you are on, the area, and the type of space. A commercial specialist follows up with the next questions.' },
      { q: 'Should I tour before I know the term I need?', a: 'A tour is useful after the brief is clear. Otherwise two spaces can look similar and still fail the way you need to operate.' },
    ],
    links: [
      { href: '/commercial/buy/', label: 'Buy commercial property' },
      { href: '/commercial/guides/commercial-lease-comparison/', label: 'Lease comparison guide' },
    ],
  }),
  page({
    path: '/commercial/industrial/',
    kicker: 'Commercial',
    title: 'Industrial property across Southwestern Ontario',
    lede: 'Industrial buyers and tenants usually start with clear height, loading, power, yard, and truck access. PRIME helps compare those practical details for warehouses, shops, and industrial land in London and the surrounding region.',
    ...COMMERCIAL_PHOTO,
    assetClass: 'commercial',
    area: 'London',
    formHeading: 'Talk with an industrial specialist',
    sections: [
      { heading: 'Match the building to the operation', body: 'A distribution use, a fabrication shop, and a contractor yard do not need the same building. Share the operation first, then the preferred area and timing.' },
      { heading: 'London sits on the freight routes', body: 'London is at the junction of Highways 401 and 402, with routes toward Toronto, Windsor, and Sarnia. That location matters for shipping, labour, and customer access.' },
      { heading: 'Check the site constraints early', body: 'Zoning, truck turning, outdoor storage, and servicing can decide a site before price does. We flag the questions that belong with the municipality and your advisors.' },
    ],
    faqs: [
      { q: 'Do you cover industrial land as well as buildings?', a: 'Yes. Say whether you need an existing building, a yard, or land for a future facility, and the area you can work from.' },
      { q: 'Can a seller ask for a private conversation?', a: 'Yes. An industrial sale can start with a confidential discussion of the property, the tenancy, and who should see it.' },
    ],
    links: [
      { href: '/commercial/guides/london-industrial-location/', label: 'London industrial location guide' },
      { href: '/commercial/land-development/', label: 'Land and development' },
    ],
  }),
  page({
    path: '/commercial/land-development/',
    kicker: 'Commercial',
    title: 'Commercial land and development sites',
    lede: 'A development site is only as useful as its planning, servicing, and access. PRIME helps buyers and owners talk through commercial land in Southwestern Ontario before a purchase or a sale is treated as settled.',
    ...LAND_PHOTO,
    assetClass: 'commercial',
    area: 'London',
    formHeading: 'Ask about a development site',
    sections: [
      { heading: 'Planning comes before the sketch', body: 'Official plan designation, zoning, and any site-plan history tell you what the municipality has already contemplated. Those documents belong in the first review, not after an offer.' },
      { heading: 'Servicing and access set the real timeline', body: 'Water, sanitary, storm, road access, and easements can change both cost and schedule. A specialist helps you list the questions for the municipality and your consultants.' },
      { heading: 'Sellers need a clear land story', body: 'If you are selling development land, buyers will ask what is permitted, what is serviced, and what studies already exist. PRIME helps organize that conversation without inventing approvals that are not in hand.' },
    ],
    faqs: [
      { q: 'Can PRIME confirm zoning for me?', a: 'We can help you gather the questions and the public planning context. The municipality remains the source for a formal zoning confirmation.' },
      { q: 'Do you work with owners who are not ready to list?', a: 'Yes. A private conversation can cover the site, the timing, and whether a sale, a lease, or a later launch is the better next step.' },
    ],
    links: [
      { href: '/commercial/industrial/', label: 'Industrial property' },
      { href: '/vacant-land/', label: 'Vacant land' },
    ],
  }),
  page({
    path: '/commercial/southwestern-ontario/',
    kicker: 'Commercial',
    title: 'Commercial real estate across Southwestern Ontario',
    lede: 'Commercial work here is regional. A buyer in London, a landlord in Sarnia, and an owner in Huron County are not shopping the same streets. PRIME keeps the search tied to the community, the asset class, and the way the property will be used.',
    ...COMMERCIAL_PHOTO,
    assetClass: 'commercial',
    area: '',
    formHeading: 'Talk with a regional commercial specialist',
    sections: [
      { heading: 'One region, several commercial centres', body: 'London is the largest commercial centre, with highway links in several directions. Sarnia, Woodstock, St. Thomas, and the lakeshore towns each have their own tenant mix and land supply.' },
      { heading: 'Choose the asset class first', body: 'Retail, office, industrial, multi-residential, and development land need different questions. Starting with the asset class keeps the conversation specific.' },
      { heading: 'Local follow-up, not a generic feed', body: 'Share the area and the use. A PRIME commercial specialist follows up by email with the next questions and any current options that fit.' },
    ],
    faqs: [
      { q: 'Which communities do you cover?', a: 'PRIME works across Southwestern Ontario, including London, Middlesex, Huron, Lambton, Elgin, Oxford, Perth, and Chatham-Kent.' },
      { q: 'Can I ask about more than one town?', a: 'Yes. Name the communities and the asset class. The specialist can compare how those markets differ for your use.' },
    ],
    links: [
      { href: '/commercial/', label: 'Commercial home' },
      { href: '/london/commercial/', label: 'London commercial' },
      { href: '/communities/', label: 'Communities' },
    ],
  }),
  page({
    path: '/commercial/guides/',
    kicker: 'Commercial',
    title: 'Commercial guides for buying, leasing, and selling',
    lede: 'These guides are working notes for commercial decisions in Southwestern Ontario. They do not replace legal, lending, or planning advice. They help you arrive at the conversation with PRIME already knowing which questions matter.',
    ...COMMERCIAL_PHOTO,
    assetClass: 'commercial',
    area: 'London',
    formHeading: 'Ask a commercial specialist',
    sections: [
      { heading: 'Use the guide that matches the decision', body: 'Sale preparation, acquisition, lease comparison, and industrial location each need a different checklist. Open the guide that matches the decision in front of you, then send the remaining questions.' },
      { heading: 'Keep property facts separate from assumptions', body: 'A guide can tell you what to ask. It cannot tell you the rent, the zoning result, or the condition of a specific building. Those details are confirmed for the property you are considering.' },
    ],
    faqs: [
      { q: 'Are these guides a substitute for professional advice?', a: 'No. They organize the real estate questions. Lawyers, lenders, planners, and inspectors still review the items that belong to them.' },
      { q: 'Can I send a question that is not covered here?', a: 'Yes. Use the form and describe the property or the decision. A specialist replies by email.' },
    ],
    links: [
      { href: '/commercial/guides/commercial-property-sale-preparation/', label: 'Sale preparation' },
      { href: '/commercial/guides/commercial-acquisition-checklist/', label: 'Acquisition checklist' },
      { href: '/commercial/guides/commercial-lease-comparison/', label: 'Lease comparison' },
      { href: '/commercial/guides/london-industrial-location/', label: 'London industrial location' },
    ],
  }),
  page({
    path: '/commercial/guides/commercial-property-sale-preparation/',
    kicker: 'Commercial guide',
    title: 'Prepare a commercial property for sale',
    lede: 'A commercial sale is easier to discuss when the use, the income, and the documents are already organized. This guide lists the preparation work owners in Southwestern Ontario usually gather before a property is shown.',
    image: '/images/areas/area-london.jpg',
    imageAlt: 'Downtown London streetscape photographed by PRIME Media',
    assetClass: 'commercial',
    area: 'London',
    formHeading: 'Ask about selling a commercial property',
    sections: [
      { heading: 'Gather the operating picture', body: 'Rent roll, lease expiry dates, recoveries, vacancies, and recent capital work help a buyer understand the property. Keep estimates separate from documents you can actually provide.' },
      { heading: 'Decide who should see the property', body: 'Some sales are public. Others start with a quieter conversation. Tell PRIME whether confidentiality matters before outreach begins.' },
      { heading: 'Prepare the building for questions', body: 'Access, parking, roof, mechanical systems, and environmental history are common buyer questions. You do not need every answer on day one, but you should know which advisors will supply them.' },
    ],
    faqs: [
      { q: 'Should I renovate before I sell?', a: 'Only if the work solves a problem a buyer will price anyway. A specialist can talk through preparation without promising a higher sale result.' },
      { q: 'What if the property is leased?', a: 'Lease terms, notice periods, and tenant cooperation affect showings and timing. Share what you can, and keep confidential tenant details out of a general web form.' },
    ],
    links: [
      { href: '/commercial/sell/', label: 'Sell commercial property' },
      { href: '/commercial/guides/', label: 'All commercial guides' },
    ],
  }),
  page({
    path: '/commercial/guides/commercial-acquisition-checklist/',
    kicker: 'Commercial guide',
    title: 'Commercial acquisition checklist',
    lede: 'Before you pursue a commercial purchase, separate the property questions from the financing and legal questions. This checklist is the real estate side of that review for buyers in Southwestern Ontario.',
    ...COMMERCIAL_PHOTO,
    assetClass: 'commercial',
    area: 'London',
    formHeading: 'Ask about a commercial acquisition',
    sections: [
      { heading: 'Confirm the intended use', body: 'Write down what the property must do on day one and what might change later. Then check whether the location, zoning, and building can support that use.' },
      { heading: 'List the documents to request', body: 'Survey, leases, operating costs, tax bills, and any available building reports are typical requests. Missing documents are a reason to ask, not a reason to assume.' },
      { heading: 'Plan the professional reviews', body: 'A lawyer, lender, inspector, and sometimes an environmental consultant each review a different part of the purchase. PRIME helps keep the real estate questions moving while those reviews happen.' },
    ],
    faqs: [
      { q: 'Can I make an offer before every document arrives?', a: 'Some buyers do, with conditions that match the missing information. Your lawyer should review any offer before you rely on it.' },
      { q: 'What should I send PRIME first?', a: 'The use, the area, the approximate size, and whether you are buying for your own operation or as an investment.' },
    ],
    links: [
      { href: '/commercial/buy/', label: 'Buy commercial property' },
      { href: '/commercial/guides/', label: 'All commercial guides' },
    ],
  }),
  page({
    path: '/commercial/guides/commercial-lease-comparison/',
    kicker: 'Commercial guide',
    title: 'Compare commercial leases on the same terms',
    lede: 'Two lease proposals can look similar until the term, the additional rent, and the repair obligations are lined up. Use this guide to compare commercial space in Southwestern Ontario on the same points.',
    ...COMMERCIAL_PHOTO,
    assetClass: 'commercial',
    area: 'London',
    formHeading: 'Ask about a lease comparison',
    sections: [
      { heading: 'Put the term and the options in one place', body: 'Start date, length of term, renewal options, and any early termination rights change the value of a proposal. Write them beside the rent rather than treating rent as the only number.' },
      { heading: 'Separate base rent from additional rent', body: 'Taxes, insurance, maintenance, and utilities may sit outside the base rent. Ask what is included, what is estimated, and how those amounts are reconciled.' },
      { heading: 'Read who repairs what', body: 'The condition of the space at possession, and who maintains the roof, structure, and mechanical systems, can outweigh a small difference in rent. Have your lawyer review the lease before you sign.' },
    ],
    faqs: [
      { q: 'Can PRIME review a lease I already received?', a: 'A specialist can help you list the business questions. Legal review of the lease itself belongs with your lawyer.' },
      { q: 'Should I compare a lease with a purchase?', a: 'Yes, if both are realistic. Share the use and the time horizon so the comparison stays practical.' },
    ],
    links: [
      { href: '/commercial/leasing/', label: 'Commercial leasing' },
      { href: '/commercial/guides/', label: 'All commercial guides' },
    ],
  }),
  page({
    path: '/commercial/guides/london-industrial-location/',
    kicker: 'Commercial guide',
    title: 'London as an industrial location',
    lede: 'London sits in the middle of Southwestern Ontario, at the junction of Highways 401 and 402. That position is useful for industrial users who need access to Toronto, Windsor, Sarnia, and the surrounding counties.',
    ...LONDON_PHOTO,
    assetClass: 'commercial',
    area: 'London',
    formHeading: 'Ask about industrial space in London',
    sections: [
      { heading: 'Start with the route that matters to you', body: 'A supplier moving goods east, a firm serving the border, and a local contractor do not need the same corner of the city. Name the trips that happen every week.' },
      { heading: 'Match the district to the building need', body: 'Clear height, trailer parking, outdoor storage, and power vary by property. The city location is only useful if the building can support the operation.' },
      { heading: 'Confirm the site details locally', body: 'Zoning, truck access, and servicing are property-specific. PRIME can help you shortlist locations and list the questions for the City of London and your advisors.' },
    ],
    faqs: [
      { q: 'Is this guide only for warehouses?', a: 'No. Industrial users also include shops, yards, and businesses that need loading and truck access. Describe the operation.' },
      { q: 'Do you also cover industrial property outside London?', a: 'Yes. If London is one option among several Southwestern Ontario communities, say which other areas you can consider.' },
    ],
    links: [
      { href: '/commercial/industrial/', label: 'Industrial property' },
      { href: '/london/commercial/', label: 'London commercial' },
    ],
  }),
  page({
    path: '/new-development/the-chase-at-deer-ridge-bayfield/',
    kicker: 'New development · Bayfield',
    title: 'The Chase at Deer Ridge in Bayfield',
    lede: 'The Chase at Deer Ridge is a new-development project in Bayfield, the Lake Huron village at the Bayfield River. PRIME can register your interest and share current project information privately as it is confirmed.',
    ...WATER_PHOTO,
    assetClass: 'new_development',
    area: 'Bayfield',
    formHeading: 'VIP private info and registration',
    sections: [
      { heading: 'What we can say now', body: 'The project is identified with Bayfield. Prices, available homes, lot counts, and dates are not published on this page. Ask PRIME for the current details before you make plans around a specific home or lot.' },
      { heading: 'Why buyers look at Bayfield', body: 'Bayfield is a village on the Lake Huron shore, with a main street, a river harbour, and a quieter pace than the larger beach towns. Buyers often compare it with nearby shoreline communities before they choose a project.' },
      { heading: 'How registration works', body: 'Send your name, email, and what you want to know. A PRIME specialist follows up with the current project information that can be shared, and with the questions that still need confirmation.' },
    ],
    faqs: [
      { q: 'Are prices or release dates listed here?', a: 'No. This page does not publish prices, unit counts, or dates. Those details are confirmed with PRIME for the current release.' },
      { q: 'Can I register before I have chosen a lot?', a: 'Yes. Registration is a request for private information. It is not a purchase agreement.' },
    ],
    links: [
      { href: '/bayfield/', label: 'Bayfield' },
      { href: '/new-development/', label: 'All new development' },
    ],
  }),
  page({
    path: '/new-development/halcyon-homes-heathwoods-lambeth/',
    kicker: 'New development · Lambeth',
    title: 'Halcyon Homes Heathwoods in Lambeth',
    lede: 'Halcyon Homes Heathwoods is a new-development project in Lambeth, on the southwest side of London. Register for VIP private information and a PRIME specialist will follow up with the current details that can be shared.',
    ...NEW_HOME_PHOTO,
    assetClass: 'new_development',
    area: 'London',
    formHeading: 'VIP private info and registration',
    sections: [
      { heading: 'A London-area new home search', body: 'Lambeth sits in southwest London, close to the roads that lead toward Byron, Highway 402, and the city. Buyers looking at a new home here usually compare commute, schools, and the surrounding neighbourhoods.' },
      { heading: 'What this page does not invent', body: 'This page does not publish prices, the number of homes, or construction dates. Those facts change, and they are confirmed directly with PRIME for the current offering.' },
      { heading: 'Register for a private update', body: 'Tell us whether you are buying for yourself, comparing a resale home, or watching the project for a later move. The follow-up stays specific to Heathwoods.' },
    ],
    faqs: [
      { q: 'Is Heathwoods the same as a resale listing in Lambeth?', a: 'No. This page is for the Halcyon Homes project. Resale homes in the area are searched separately.' },
      { q: 'Will registration hold a home?', a: 'No. Registration asks for information. Any hold or purchase follows the builder process and a written agreement.' },
    ],
    links: [
      { href: '/london/', label: 'London' },
      { href: '/london/byron/', label: 'Byron' },
      { href: '/new-development/', label: 'All new development' },
    ],
  }),
  page({
    path: '/new-development/landings-port-stanley/',
    kicker: 'New development · Port Stanley',
    title: 'Landings in Port Stanley',
    lede: 'The Landings Condos is a Domus Developments community in Port Stanley. The bungalow townhome designs put everyday living on the main floor, with basement space that can add flexibility.',
    ...STANLEY_PHOTO,
    assetClass: 'new_development',
    area: 'Port Stanley',
    formHeading: 'VIP private info and registration',
    sections: [
      { heading: 'Compare the layout with daily life', body: 'Look at the main-floor plan, the garage, and the storage against the way you want to use the home. That comparison matters whether you are buying or preparing to sell a current home.' },
      { heading: 'Port Stanley setting', body: 'Port Stanley is a Lake Erie harbour village with a main beach and a walkable main street. Buyers often weigh that setting against London and other Elgin County communities.' },
      { heading: 'Current details stay with the project', body: 'Prices, available homes, and completion timing can change. Register below for current floor plans, pricing, and availability directly from our team.' },
    ],
    faqs: [
      { q: 'Who is the developer?', a: 'The Landings Condos is a Domus Developments community in Port Stanley.' },
      { q: 'Can I register for private project information?', a: 'Yes. Use the form and a PRIME specialist will follow up with the current details that can be shared.' },
    ],
    links: [
      { href: '/port-stanley/', label: 'Port Stanley' },
      { href: '/new-development/', label: 'All new development' },
    ],
  }),
  page({
    path: '/new-development/south-of-main-grand-bend/',
    kicker: 'New development · Grand Bend',
    title: 'South of Main in Grand Bend',
    lede: 'South of Main is a new-development project in Grand Bend, the Lake Huron beach town where the Ausable River meets the lake. Register for VIP private information and PRIME will follow up with the current project details.',
    ...BEND_PHOTO,
    assetClass: 'new_development',
    area: 'Grand Bend',
    formHeading: 'VIP private info and registration',
    sections: [
      { heading: 'Grand Bend as a place to live', body: 'Grand Bend has a main street, a marina, and a shoreline that draws both year-round residents and seasonal owners. A new home search here usually starts with how often you will use the property and how close you want to be to the beach and the village.' },
      { heading: 'Project facts stay current, not assumed', body: 'This page does not publish prices, unit counts, or dates. Ask PRIME for the current South of Main information before you plan a visit or a purchase.' },
      { heading: 'Register once, with a clear question', body: 'Say whether you want a primary home, a seasonal place, or a comparison with resale homes in Grand Bend. The reply can then stay focused.' },
    ],
    faqs: [
      { q: 'Is South of Main a resale neighbourhood page?', a: 'No. This is the project page. Grand Bend resale homes are searched from the Grand Bend community pages.' },
      { q: 'Can PRIME arrange a conversation before I travel?', a: 'Yes. Register first so the specialist knows what you need confirmed.' },
    ],
    links: [
      { href: '/grand-bend/', label: 'Grand Bend' },
      { href: '/grand-bend/living-in-grand-bend/', label: 'Living in Grand Bend' },
      { href: '/new-development/', label: 'All new development' },
    ],
  }),
  page({
    path: '/new-development/sunningdale-court/',
    kicker: 'New development · London',
    title: 'Sunningdale Court in north London',
    lede: 'Sunningdale Court is a Crown Homes custom-home community in north London. It sits south of Sunningdale Road, between Medway Valley and Wonderland Road. Sunningdale Court and Sunningdale Crossing are separate communities.',
    ...NEW_HOME_PHOTO,
    assetClass: 'new_development',
    area: 'London',
    formHeading: 'VIP private info and registration',
    sections: [
      { heading: 'Start with the way you want to live', body: 'Custom-home options are easier to compare after you know the rooms, the outdoor space, and the daily routes that matter. Then the home design and the setting can be judged against that brief.' },
      { heading: 'Keep the two Sunningdale communities distinct', body: 'Sunningdale Court and Sunningdale Crossing are separate communities. Tell PRIME which one interests you so the questions reach the right project.' },
      { heading: 'No published price or date list here', body: 'Prices, available homes, and timing can change. This page does not invent those figures. Ask for the current Sunningdale Court details before you make plans.' },
    ],
    faqs: [
      { q: 'Who builds at Sunningdale Court?', a: 'PRIME presents Sunningdale Court as a Crown Homes custom-home community in north London.' },
      { q: 'Can I register for private information?', a: 'Yes. Use the VIP form and a specialist will follow up with the current details that can be shared.' },
    ],
    links: [
      { href: '/london/', label: 'London' },
      { href: '/new-development/', label: 'All new development' },
    ],
  }),
  page({
    path: '/new-development/kent-villas-lucan/',
    kicker: 'New development · Lucan',
    title: 'Kent Villas in Lucan',
    lede: 'Kent Villas is a new-development project in Lucan, the North Middlesex town on the road between London and Lake Huron. Register for VIP private information and a PRIME specialist will follow up with the current details.',
    ...NEW_HOME_PHOTO,
    assetClass: 'new_development',
    area: 'Lucan',
    formHeading: 'VIP private info and registration',
    sections: [
      { heading: 'Lucan as a home base', body: 'Lucan appeals to buyers who want a smaller town and a practical drive to London or the lake. A new-home conversation here usually includes commute, lot setting, and how the project compares with resale homes in town.' },
      { heading: 'Only confirmed project facts', body: 'This page does not publish prices, unit counts, or dates. Those details are confirmed with PRIME for the current Kent Villas offering.' },
      { heading: 'Register with your timing', body: 'Say whether you are ready to tour, comparing towns, or watching for a later release. The follow-up can match that stage.' },
    ],
    faqs: [
      { q: 'Is Kent Villas in London?', a: 'No. The project is identified with Lucan in North Middlesex.' },
      { q: 'Does registration create a purchase?', a: 'No. It is a request for private project information.' },
    ],
    links: [
      { href: '/lucan/', label: 'Lucan' },
      { href: '/new-development/', label: 'All new development' },
    ],
  }),
  page({
    path: '/new-development/westwood-estates-parkhill/',
    kicker: 'New development · Parkhill',
    title: 'Westwood Estates in Parkhill',
    lede: 'Westwood Estates is a new-development project in Parkhill, in Huron County. Register for VIP private information and PRIME will follow up with the current project details that can be shared.',
    ...ESTATE_PHOTO,
    assetClass: 'new_development',
    area: 'Parkhill',
    formHeading: 'VIP private info and registration',
    sections: [
      { heading: 'Parkhill and the surrounding county', body: 'Parkhill is a Huron County community west of London. Buyers looking at a new home here often compare village life, rural roads, and the drive to London or the Lake Huron shore.' },
      { heading: 'Project details are confirmed, not guessed', body: 'This page does not publish prices, unit counts, or dates. Ask PRIME for the current Westwood Estates information before you plan around a specific home or lot.' },
      { heading: 'A private registration', body: 'Send the questions you want answered. A specialist replies by email with the current information and the items that still need confirmation.' },
    ],
    faqs: [
      { q: 'Is Westwood Estates in London?', a: 'No. The project is identified with Parkhill in Huron County.' },
      { q: 'Can I ask about nearby resale homes too?', a: 'Yes. Say so in the form if you want the new-home conversation and a resale comparison.' },
    ],
    links: [
      { href: '/huron-county/', label: 'Huron County' },
      { href: '/new-development/', label: 'All new development' },
    ],
  }),
  page({
    path: '/long-point/guides/',
    kicker: 'Long Point',
    title: 'Long Point real estate guides',
    lede: 'Long Point sits on Lake Erie near Port Rowan in Norfolk County. These guides help you compare living on the point, looking at BB Ranch Estates, and deciding what to ask before you buy.',
    ...WATER_PHOTO,
    assetClass: 'residential',
    area: 'Long Point',
    formHeading: 'Ask a Long Point specialist',
    sections: [
      { heading: 'Start with how you will use the property', body: 'A year-round home, a seasonal cottage, and a vacant lot raise different questions about access, services, and shoreline. Write that use down before you tour.' },
      { heading: 'Use the guide that matches the search', body: 'Living in Long Point covers daily life and the setting. BB Ranch Estates covers the lot and home community near Long Point Bay. Open the guide that matches the search, then send the remaining questions.' },
    ],
    faqs: [
      { q: 'Is Long Point the same as Port Rowan?', a: 'They are closely connected. Long Point is the Lake Erie point and bay setting, and Port Rowan is the nearby community many buyers use as a base.' },
      { q: 'Can I ask about both a home and a lot?', a: 'Yes. Say which you are considering, or that you are still comparing the two.' },
    ],
    links: [
      { href: '/long-point/living-in-long-point/', label: 'Living in Long Point' },
      { href: '/long-point/bb-ranch-estates/', label: 'BB Ranch Estates' },
      { href: '/long-point/', label: 'Long Point homes' },
    ],
  }),
  page({
    path: '/long-point/bb-ranch-estates/',
    kicker: 'Long Point',
    title: 'BB Ranch Estates near Long Point',
    lede: 'BB Ranch Estates is a 37-lot, year-round community near Long Point Bay in Port Rowan, with waterfront-view lots, homes, and a custom-build path.',
    ...WATER_PHOTO,
    assetClass: 'residential',
    area: 'Long Point',
    formHeading: 'Ask about BB Ranch Estates',
    sections: [
      { heading: 'Lots, homes, and a custom build', body: 'Some buyers want a finished home. Others want a lot and a custom-build path. Tell PRIME which of those you are considering so the conversation stays specific.' },
      { heading: 'Year-round community near the bay', body: 'The community is described as year-round and near Long Point Bay. Ask how access, services, and the view work for the particular lot or home you are considering. Those details are property-specific.' },
      { heading: 'Confirm before you plan', body: 'Availability and pricing change. This page does not publish a current price list. A specialist can follow up with the information that can be shared now.' },
    ],
    faqs: [
      { q: 'How many lots are in BB Ranch Estates?', a: 'The community is described as a 37-lot, year-round community near Long Point Bay in Port Rowan.' },
      { q: 'Can I ask about building on a lot?', a: 'Yes. Say whether you want a home, a lot, or a custom-build conversation.' },
    ],
    links: [
      { href: '/long-point/guides/', label: 'Long Point guides' },
      { href: '/long-point/', label: 'Long Point' },
    ],
  }),
  page({
    path: '/long-point/living-in-long-point/',
    kicker: 'Long Point',
    title: 'Living in Long Point',
    lede: 'Living in Long Point means choosing a Lake Erie setting near Port Rowan and deciding whether the property will be a year-round home, a seasonal retreat, or a place you visit often.',
    ...WATER_PHOTO,
    assetClass: 'residential',
    area: 'Long Point',
    formHeading: 'Ask about living in Long Point',
    sections: [
      { heading: 'Daily life and the season', body: 'Shoreline communities change with the season. Ask about winter access, services, and the drive to groceries, health care, and work before you treat a summer visit as the whole picture.' },
      { heading: 'Homes, cottages, and land', body: 'Long Point searches often mix homes, cottages, waterfront, and vacant land. Compare the property type with the way you will actually use it.' },
      { heading: 'A local conversation', body: 'A PRIME specialist can talk through the setting and the questions to ask on a specific property. Shoreline, well, septic, and access details are confirmed for that property, not assumed from the town name.' },
    ],
    faqs: [
      { q: 'Can I live in Long Point year-round?', a: 'Some owners do. Confirm access, services, and the specific property before you decide. A summer visit does not answer the winter questions.' },
      { q: 'Where should I start if I am new to the area?', a: 'Start with how you will use the property, then compare Long Point with nearby Norfolk County communities.' },
    ],
    links: [
      { href: '/long-point/guides/', label: 'Long Point guides' },
      { href: '/waterfront/buying-waterfront-property-ontario/', label: 'Buying waterfront property' },
    ],
  }),
  page({
    path: '/grand-bend/living-in-grand-bend/',
    kicker: 'Grand Bend',
    title: 'Living in Grand Bend',
    lede: 'Grand Bend is a Lake Huron beach town with a main street, a marina, and a shoreline that draws year-round residents and seasonal owners. Living here is a choice about pace, water, and the drive to larger centres.',
    ...BEND_PHOTO,
    assetClass: 'residential',
    area: 'Grand Bend',
    formHeading: 'Ask about living in Grand Bend',
    sections: [
      { heading: 'Village, beach, and river', body: 'The beach and the Ausable River mouth shape the town. Buyers usually decide how close they want to be to the water, the main street, and the roads that lead inland.' },
      { heading: 'Year-round or seasonal use', body: 'A primary home and a seasonal property need different questions about heating, access, and maintenance. Say which use you have in mind before you compare listings.' },
      { heading: 'New homes and resale homes', body: 'Grand Bend has both resale homes and new-development projects, including South of Main. Keep those searches distinct so the follow-up matches the property type.' },
    ],
    faqs: [
      { q: 'Is Grand Bend only a summer town?', a: 'No. People live there year-round, and seasonal ownership is also common. The right questions depend on how you will use the home.' },
      { q: 'Can PRIME watch Grand Bend listings for me?', a: 'Yes. Ask a specialist to watch the search, or use the form on this page to start the conversation.' },
    ],
    links: [
      { href: '/grand-bend/', label: 'Grand Bend homes' },
      { href: '/new-development/south-of-main-grand-bend/', label: 'South of Main' },
      { href: '/waterfront/', label: 'Waterfront' },
    ],
  }),
  page({
    path: '/waterfront/buying-waterfront-property-ontario/',
    kicker: 'Waterfront',
    title: 'Buying waterfront property in Ontario',
    lede: 'A waterfront purchase in Southwestern Ontario needs more than a view. Access, shoreline, services, and seasonal use all belong in the first conversation, whether the property is on Lake Huron or Lake Erie.',
    ...WATER_PHOTO,
    assetClass: 'waterfront',
    area: '',
    formHeading: 'Ask about a waterfront purchase',
    sections: [
      { heading: 'Confirm the water access', body: 'Ask whether the property has direct shoreline, a shared access, or a view without ownership of the shore. Those are different purchases, and the documents should say which one you are considering.' },
      { heading: 'Services and the season', body: 'Municipal services, a well, and a septic system change both due diligence and year-round use. Ask what serves the property and what an inspector should review.' },
      { heading: 'Compare the shoreline communities', body: 'Grand Bend, Bayfield, Port Stanley, and Long Point each offer a different lake and a different town. Choose the setting first, then the property.' },
    ],
    faqs: [
      { q: 'Do you only cover one lake?', a: 'No. PRIME helps with Lake Huron and Lake Erie waterfront searches across Southwestern Ontario.' },
      { q: 'Should I rely on listing photos for the shoreline?', a: 'No. Photos are a start. Access, erosion, and seasonal conditions need a property-specific review.' },
    ],
    links: [
      { href: '/waterfront/', label: 'Waterfront homes' },
      { href: '/grand-bend/', label: 'Grand Bend' },
      { href: '/port-stanley/', label: 'Port Stanley' },
    ],
  }),
  page({
    path: '/vacant-land/',
    kicker: 'Land',
    title: 'Vacant land in Southwestern Ontario',
    lede: 'Vacant land is a search for use, access, and servicing. PRIME helps buyers and owners talk through lots, rural parcels, and development land without treating an empty field as a finished home.',
    ...LAND_PHOTO,
    assetClass: 'farms_land',
    area: '',
    formHeading: 'Ask about vacant land',
    sections: [
      { heading: 'Name the intended use', body: 'A building lot, a recreational parcel, farm land, and a commercial site are different searches. The use decides which zoning and servicing questions come first.' },
      { heading: 'Access and services', body: 'Road access, hydro, water, and septic or municipal services can decide whether land is usable for your plan. Ask what exists today and what would still need approval.' },
      { heading: 'Local context', body: 'A lot in a village, a parcel near a shoreline, and acreage in a county township each come with different neighbours and rules. Start with the community, then the parcel.' },
    ],
    faqs: [
      { q: 'Can I buy land before I know I can build?', a: 'You can look, but confirm the planning and servicing questions with the municipality and your advisors before you rely on a building plan.' },
      { q: 'Do you also help owners sell land?', a: 'Yes. Share the location, the approximate size, and the current use.' },
    ],
    links: [
      { href: '/vacant-land/buying-vacant-land-ontario/', label: 'Buying vacant land guide' },
      { href: '/farms/', label: 'Farms and land' },
      { href: '/commercial/land-development/', label: 'Commercial land' },
    ],
  }),
  page({
    path: '/vacant-land/buying-vacant-land-ontario/',
    kicker: 'Land guide',
    title: 'Buying vacant land in Ontario',
    lede: 'Buying vacant land in Ontario is a due-diligence exercise. The parcel has to support the use you have in mind, and the documents have to match what you saw on the visit.',
    ...LAND_PHOTO,
    assetClass: 'farms_land',
    area: '',
    formHeading: 'Ask about buying vacant land',
    sections: [
      { heading: 'Walk the land with a purpose', body: 'Note access, drainage, neighbouring uses, and any visible easements. A pleasant visit is not the same as a buildable or usable parcel.' },
      { heading: 'Ask for the planning context', body: 'Zoning, official plan designation, and any conservation or shoreline constraints belong in the review. The municipality is the source for a formal answer.' },
      { heading: 'Keep conditions tied to the unknowns', body: 'If servicing, a survey, or a planning answer is still open, talk with your lawyer about how the offer should handle that. PRIME can help you list the real estate questions.' },
    ],
    faqs: [
      { q: 'Is vacant land cheaper to buy than a home?', a: 'The purchase price is only part of the cost. Servicing, studies, and approvals can change the real budget. Confirm those items for the parcel.' },
      { q: 'What should I send PRIME?', a: 'The community, the intended use, and whether you need a building lot, acreage, or a commercial site.' },
    ],
    links: [
      { href: '/vacant-land/', label: 'Vacant land overview' },
      { href: '/farms/', label: 'Farms' },
    ],
  }),
];

const BY_PATH = new Map(LEAD_PAGES.map(item => [item.path, item]));

export function leadPageByPath(path) {
  return BY_PATH.get(path) || null;
}

export function leadPageWordCount(page) {
  const text = [
    page.title,
    page.lede,
    ...(page.sections || []).flatMap(section => [section.heading, section.body]),
    ...(page.faqs || []).flatMap(item => [item.q, item.a]),
  ].join(' ');
  return text.split(/\s+/).filter(Boolean).length;
}
