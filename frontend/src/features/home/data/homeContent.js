// Home page text. Editable in the CMS (Website › Home); the components in
// features/home/components render it. Icons, images and links are settings,
// not copy, and are never shown as editable fields.

export const HOME_COPY_ID = '/'

export const homeContent = {
  hero: {
    image: '/home/visuals/hero-1.png',
    eyebrow: 'AI-Powered CX. Human-Centred Impact.',
    titleLines: ['Smarter Customer Experiences.', 'Powered by AI.', 'Driven by People.'],
    lede:
      'Yamurai OmniContact helps organisations deliver better customer experiences and run smarter operations through AI-powered customer engagement, intelligent business processes and scalable support services. We combine advanced technology with the human touch to help businesses grow without growing their overheads.',
    primaryButton: 'Talk to Our Experts',
    secondaryButton: 'Explore Our Solutions',
    benefits: [
      { icon: 'gear', title: 'AI-Enabled', text: 'customer operations' },
      { icon: 'team', title: 'Human-to-Human', text: 'service philosophy' },
      { icon: 'bars', title: 'Flexible, scalable', text: 'delivery' },
      { icon: 'globe', title: 'Part of the Econet', text: 'innovation ecosystem' },
    ],
    card: 'African expertise. Global ambition. Human-centred delivery.',
  },
  logos: {
    eyebrow: 'Trusted by leading organisations',
    images: [
      '/partners/partner (1).jpg',
      '/partners/partner (2).png',
      '/partners/partner (3).png',
      '/partners/partner (4).png',
      '/partners/partner (5).png',
      '/partners/partner (6).png',
    ],
  },
  solutions: {
    eyebrow: 'Our solutions',
    heading: 'Intelligent Solutions. Real Business Outcomes.',
    intro:
      'From customer engagement to marketing execution and AI data services, our solutions bring together technology, skilled people and practical expertise to help your business operate efficiently, serve customers better and scale with confidence.',
    link: 'View all solutions',
    items: [
      {
        icon: 'headset',
        title: 'AI-Powered Customer Experience & BPO',
        text: 'Deliver responsive, personalised customer support across channels with AI-enabled workflows and skilled human teams. Improve service quality, efficiency and customer loyalty.',
        href: '/solutions/customer-experience-solutions',
        image: '/home/visuals/bpo-service.png',
        link: 'Explore CX & BPO',
      },
      {
        icon: 'chart',
        title: 'Marketing as a Service (MaaS)',
        text: 'Access the strategy, creative, campaigns and performance expertise you need to attract customers and accelerate growth, without building a large in-house team.',
        href: '/marketing-as-a-service',
        image: '/home/visuals/maas-service.png',
        link: 'Explore MaaS',
      },
      {
        icon: 'book',
        title: 'ARAMS School Management',
        text: 'Connect school administration, communication and day-to-day processes through one digital platform designed to make education management simpler.',
        href: '/arams',
        image: '/home/visuals/arams-service.png',
        link: 'Explore ARAMS',
      },
      {
        icon: 'coins',
        title: 'AI Data Labelling & Annotation',
        text: 'Support the development of reliable AI systems with accurate, secure and scalable data annotation delivered by trained teams.',
        href: '/data-annotation-labelling',
        image: '/home/visuals/ai-globe.png',
        link: 'Explore Data Services',
      },
    ],
  },
  why: {
    image: '/home/visuals/bpo-service.png',
    eyebrow: 'Why Yamurai OmniContact',
    heading: 'The Intelligence of AI. The Power of Human Connection.',
    intro:
      'We believe the future of customer experience is not human or machine. It is the best of both. Our Human-to-Human philosophy puts people at the centre while using AI to make every interaction more effective.',
    points: [
      { icon: 'gear', title: 'AI with purpose', text: 'Apply intelligent technology to improve speed, consistency and service outcomes.' },
      { icon: 'team', title: 'Human-to-Human by design', text: 'Keep empathy, judgement and meaningful connection at the heart of customer engagement.' },
      { icon: 'globe', title: 'African roots, global outlook', text: 'Combine regional insight with delivery models designed to support organisations worldwide.' },
      { icon: 'bars', title: 'Scale without unnecessary overhead', text: 'Expand capacity and capability through flexible teams, processes and technology.' },
      { icon: 'bulb', title: 'Powered by an innovation ecosystem', text: 'Draw on the credibility and forward-looking ambition of the Econet ecosystem.' },
    ],
    button: 'Discover Our Story',
  },
  impact: {
    eyebrow: 'Our impact',
    heading: 'Helping Businesses Grow Beyond Their Boundaries',
    intro:
      'We help organisations expand their capabilities, serve more customers and enter new markets without needing to grow their physical footprint at the same pace. By combining AI, smart processes and human expertise, we make scalable operations more accessible.',
    tagline: 'Built in Africa. Ready for the world.',
    stats: [
      { icon: 'star', value: '30%', label: 'average improvement in customer satisfaction' },
      { icon: 'gear', value: '25%', label: 'increase in operational efficiency' },
      { icon: 'team', value: '100M+', label: 'customer interactions handled annually' },
      { icon: 'check', value: '99%', label: 'client retention rate' },
    ],
  },
  testimonials: {
    eyebrow: 'Client experience',
    heading: 'Trusted to Deliver Where It Matters',
    intro: 'Strong partnerships are built on reliable delivery, responsive support and measurable business value.',
    items: [
      {
        quote:
          'OmniContact BPO Services has supplied Edgars Stores with a USSD platform. During this time, their technical and operational support has been consistent, professional, and timeous and above all, they met our expectations.',
        title: 'Database Administrator (IT) | ICT Project Manager',
        company: 'Edgars',
      },
      {
        quote:
          'We used OmniContact to provide Helpdesk and Contact Centre services and I am extremely pleased with the quality of service they were able to provide. OmniContact BPO Services has proven to be professional, consistent, and dedicated to providing us with solutions that meet and exceed our expectations.',
        title: 'Head Customer Engagement',
        company: 'Econet Wireless (PVT) LTD',
      },
      {
        quote:
          'Our organization utilized OmniContact for both Inbound and Outbound Contact Centre services, and I must say that we were thoroughly impressed with the level of service they delivered. OmniContact BPO Services has consistently demonstrated professionalism, reliability, and a strong commitment to providing us with solutions that not only meet but exceed our expectations. Their dedication to excellence has truly set them apart in the industry.',
        title: 'Head Marketing and CX',
        company: 'Gain Cash n Carry',
      },
      {
        quote:
          'OmniContact BPO Services has supplied Steward Bank with a Call Center system for over five years. During this time, their technical and operational support has been consistent, professional, timeous and above all, they met our expectations.',
        title: 'Head: Customer Experience',
        company: 'Steward Bank',
      },
      {
        quote:
          'We have worked on several campaigns with Omni since 2020 and they have never failed us, as they have always been able to deliver, making them a reliable partner to work with. The company brought along splendid work ethic & strategies that involved targeting the right clientele through the use of well-trained telesales agents for product pitching. It is through the use of their BPO services that we have been able to transform our business model and grow our sales and profits.',
        title: 'President',
        company: 'Abstract Marketing Group Inc',
      },
      {
        quote:
          'We are a UK based company and we roped in OmniContact to assist us with the outbound calls part of our business and within 3 months of working with them our contracted agents with OmniContact grew by over 300% and at the same time we enjoyed favourable business conversions. They have beyond doubt demonstrated their ability to quickly scale up whenever we needed them to.',
        title: 'Director',
        company: 'Mortgagesmiths',
      },
      {
        quote:
          'Throughout our collaborations, OmniContact demonstrated a high level of professionalism, efficiency, and commitment to quality. Their team consistently met agreed-upon timelines and maintained excellent communication throughout the project. The data collected through their outbound call services was accurate, well-organized, and delivered in a timely manner, enabling us to make informed business decisions.',
        title: 'Research Executive',
        company: 'Topline Research Solutions',
      },
      {
        quote:
          'In our experience with them, they are quite agile, the agents perform to their best ability with an excellent productivity standard. The centre Management is well coordinated which results in less hiccups in operations, making our business sustainable. We have worked with them on two campaigns and we are in the process of working on other campaigns with them.',
        title: 'Director of Communications',
        company: 'TGG',
      },
      {
        quote:
          'Our experience with OmniContact has been nothing short of remarkable. The exam venue is outstanding, well-maintained, air-conditioned, and equipped with high-speed Wi-Fi. This has significantly contributed to a conducive exam environment for our candidates. They have gone above and beyond, particularly in assisting with SHE officers during health issues faced by students.',
        title: 'Education Manager',
        company: 'Institute of Chartered Accountants of Zimbabwe (ICAZ)',
        short: 'ICAZ',
      },
    ],
  },
  healthCheck: {
    eyebrow: 'Free assessment',
    heading: 'Is Your Customer Experience Ready for What’s Next?',
    intro:
      'Get a personalised assessment of your CX operations and discover opportunities to improve efficiency, customer satisfaction and growth.',
    button: 'Get Your Free CX Health Check',
    listHeading: 'What you’ll get:',
    items: [
      'A quick assessment of your current CX maturity',
      'Key opportunities for improvement',
      'Tailored recommendations from our experts',
      'No obligation, just actionable insight',
    ],
  },
  insights: {
    eyebrow: 'Insights & perspectives',
    heading: 'Shaping the Conversation on the Future of CX',
    intro:
      'Explore perspectives on AI-powered customer experience, intelligent business operations, the future of work and the technologies transforming how organisations serve and grow.',
    link: 'Explore Our Insights',
    readMore: 'Read more',
  },
  final: {
    eyebrow: 'Let’s build what’s next',
    heading: 'Ready to Scale Smarter?',
    body:
      'Whether you want to elevate customer experience, streamline operations or unlock new growth, our team can help you find the right combination of AI, people and processes.',
    primaryButton: 'Book a Discovery Call',
    secondaryButton: 'Request an Operations Assessment',
    note: 'Tell us about your challenge. We’ll explore the right next step together.',
  },
}
