// The cards on the home page, in order. Videos and pictures are 5:4, in public/images/home.
const SAMPLE = 'Illustrated with sample data';

export const projects = [
  {
    name: 'PadPal',
    desc: 'A roommate and room-finding app for Los Angeles.',
    skills: ['React', 'TypeScript', 'Node', 'MongoDB'],
    alsoUses: ['Express'], // lights up from the intro, but has no badge
    img: '/images/home/padpal.jpg',
    video: '/images/home/padpal.mp4',
    glow: '#3b82f6', // the colour around the card
    featured: true,
    link: '/projects/padpal',
  },
  {
    name: 'Tokyo Afterfall',
    desc: 'A UI/UX case study designing accessibility features for visually impaired Nintendo Switch players.',
    skills: ['Figma', 'UX Research', 'UI Design', 'Prototyping'],
    img: '/images/home/tokyo.jpg',
    video: '/images/home/tokyo.mp4',
    glow: '#e0708f',
    link: '/projects/tokyoAfterfall',
  },
  {
    name: 'Capability Portfolio Builder',
    desc: 'A capability portfolio management tool: drag-and-drop diagrams, built with GoJS, that show which capabilities are worth investing in.',
    skills: ['Javascript', 'Cypress', 'Flask'],
    alsoUses: ['Python'],
    img: '/images/home/capability.jpg',
    video: '/images/home/capability.mp4',
    glow: '#6d5cf5',
    note: SAMPLE,
    link: '/projects/capabilityPortfolio',
  },
  {
    name: 'Geospatial Event Mapping Platform',
    desc: 'A web platform that analyzes data from many sources and shows on a world map where events are concentrated.',
    skills: ['Next.js', 'FastAPI', 'TimescaleDB'],
    alsoUses: ['Python'],
    img: '/images/home/event-map.jpg',
    video: '/images/home/event-map.mp4',
    glow: '#e08a2b',
    note: SAMPLE,
    link: '/projects/eventMap',
  },
  {
    name: 'AI Chatbot',
    desc: 'A chatbot inside the Capability Portfolio Builder that answers from a team’s documents, and reads or changes live data on request.',
    skills: ['Python', 'RAG', 'Tool calling', 'OpenCode SDK'],
    img: '/images/home/chatbot.jpg',
    video: '/images/home/chatbot.mp4',
    glow: '#ff7a5c',
    note: SAMPLE,
    link: '/projects/capabilityChatbot',
  },
  {
    name: 'Document Relationship Explorer',
    desc: 'An interactive GoJS tree of how policies and requirements relate, with document comparison, analytics and one place for the latest version.',
    skills: ['React', 'Docker', 'Kubernetes'],
    alsoUses: ['Python'],
    img: '/images/home/documents.jpg',
    video: '/images/home/documents.mp4',
    glow: '#22a387',
    note: SAMPLE,
    link: '/projects/documentExplorer',
  },
];
