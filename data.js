// ============================================================
//  All site content lives here. Edit this file to update the site.
// ============================================================
window.PORTFOLIO = {
  name: "Harshith Subrahmanyam Kakumanu",
  shortName: "Harshith",
  handle: "harshith06",
  roles: [
    "Cybersecurity Student",
    "Security Engineer in the making",
    "CTF Player",
    "Full-Stack Builder",
  ],
  tagline:
    "Third-year B.Tech (Cyber Security) student who breaks things to understand them, then builds tools to defend them.",
  location: "Hyderabad, India",
  email: "kakumanuharshithsubrahmanyam@gmail.com",
  links: {
    github: "https://github.com/kakumanuharshithsubrahmanyam-wq",
    linkedin: "https://www.linkedin.com/in/kakumanu-harshith-subrahmanyam-56455a255/",
    tryhackme: "https://tryhackme.com/p/harshith06",
  },
  resumeUrl: "", // e.g. "resume.pdf": drop a PDF next to index.html and set this
  photo: "assets/photo.jpg", // "" hides the portrait
  siteUrl: "https://kakumanuharshithsubrahmanyam-wq.github.io/", // your live URL (used for sharing previews + SEO)
  tryhackmeBadgeId: "", // numeric public ID from tryhackme.com → Profile → Badges; "" hides the badge
  formspreeId: "xbgyqvpj", // form ID from formspree.io (e.g. "xyzabcd"); "" hides the contact form

  // What you're focused on right now (shown in About + terminal `now`).
  currently: [
    "Building toward threat detection: log analysis, query writing, mapping attack techniques",
    "ModelOps: wiring live recovery to an external approval service",
    "Looking for a security internship",
  ],

  // CTF / TryHackMe write-ups. The section stays hidden until you add one:
  // { title: "...", platform: "TryHackMe", date: "2026-11", url: "https://...", summary: "...", tags: ["web", "privesc"] }
  writeups: [],

  about: [
    "I'm a Computer Science (Cyber Security) undergraduate at Geethanjali College of Engineering & Technology, Hyderabad. My work sits where security and software meet: I like building the tools that watch networks, audit code and keep systems honest.",
    "Outside coursework I compete in CTFs, grind TryHackMe labs, and ship full-stack and blockchain projects. Right now I'm working toward threat detection and investigation: log analysis, query writing and mapping attack techniques.",
  ],

  stats: [
    { value: 8, suffix: "%", prefix: "Top ", label: "TryHackMe globally" },
    { value: 64, suffix: "+", label: "Hands-on security labs" },
    { value: 2, suffix: "×", label: "CTF podium finishes" },
    { value: 10, suffix: "+", label: "Projects shipped" },
  ],

  // category: security | software | blockchain | ai-iot
  projects: [
    {
      name: "Counterbait",
      subtitle: "Adversarially Hardened Phishing Domain Detector",
      category: "security",
      featured: true,
      repo: "Counterbait",
      stack: ["Python", "scikit-learn", "FastAPI", "pytest", "GitHub Actions"],
      summary:
        "Phishing domain detector that was trained, attacked by an adaptive attacker, hardened, and attacked again.",
      points: [
        "Found and fixed a data leak in the public PhiUSIIL dataset: models now score the hostname only, with a split grouped by host.",
        "Black-box greedy attacker that combines five realistic disguise tricks (look-alike characters, reworded words, extra subdomains, hyphens, new domain endings).",
        "Hardened the character n-gram model with a canonical view and 61,721 adversarial training examples, compared at the same false-alarm rate.",
        "Known-site check against the Tranco top 10,000 stops famous sites like google.com being flagged, without changing the models.",
        "FastAPI backend with a four-page web app (analyze, attack lab, results) and 26 pytest tests run on every push.",
      ],
      results: [
        "Attacks that got through: 41.7% → 14.3% after hardening, at the same false-alarm rate",
        "Clean accuracy kept at 87% on 32,856 unseen domains",
        "Independent dataset tested too: accuracy drops to 69%, reported openly",
      ],
      images: [{ src: "assets/projects/counterbait-analyze.jpg", alt: "Counterbait Analyze page scoring a URL with the original and hardened models" }],
    },
    {
      // Optional on any project:
      //   images: [{ src: "assets/netscope-dashboard.png", alt: "NetScope live dashboard" }],
      //   results: ["Detected all 7 attack types in a lab test with hping3 + nmap"],  (only numbers you can back up)
      name: "NetScope",
      subtitle: "Network Packet Sniffer & Traffic Analyzer",
      category: "security",
      featured: true,
      repo: "CustomPacketSniffer",
      stack: ["Python", "Scapy", "PySide6", "PyQtGraph", "SQLite"],
      summary:
        "Desktop tool for live packet capture with real-time dashboards and rule-based attack detection.",
      points: [
        "Live capture on a background thread with per-packet inspection in summary, tree, raw and hex views, plus filtering.",
        "Real-time dashboards for packets/sec, bandwidth and top talkers.",
        "Sliding-window detectors raise severity-rated alerts for port scans, SYN/ARP/ICMP/DNS floods, ping sweeps and broadcast storms.",
        "SQLite capture history, PCAP analysis and CSV/JSON/PCAP export.",
      ],
    },
    {
      name: "CryptoNex",
      subtitle: "Post-Quantum Cryptography Migration Platform",
      category: "security",
      featured: true,
      repo: "CryptoNex",
      stack: ["Python", "FastAPI", "SQLAlchemy", "React", "TypeScript", "pytest"],
      summary:
        "11-phase static analyzer that inventories crypto usage in a codebase and plans the move to post-quantum algorithms.",
      points: [
        "Ingests GitHub repos or ZIPs and inventories cryptographic usage across 7 languages, 29 algorithms and 15 manifest formats, without executing scanned code.",
        "Evidence-backed findings with confidence levels and a cryptographic bill of materials (CBOM).",
        "RSA/ECDSA → ML-KEM/ML-DSA migration planning, CI/CD policy gates and scan-drift reports.",
        "Hardened pipeline: ZIP path-traversal protection, input validation, size limits and secret redaction before storage.",
      ],
    },
    {
      name: "HarbourGate",
      subtitle: "Zero-Egress Network on AWS",
      category: "security",
      featured: true,
      stack: ["AWS VPC", "EC2", "IAM", "S3", "Nginx", "Python"],
      summary:
        "Two-tier AWS network with a private tier that has no route to the internet, verified by automated security tests. (College project, network lead.)",
      points: [
        "Public and private subnets, restrictive security groups, no NAT route for the private tier.",
        "S3 gateway endpoint with role-scoped S3 access.",
        "Nine private-tier security checks and twelve outside-in tests: reachability, IMDSv2, IAM, exposed ports, HTTP methods, rate limits, security headers.",
      ],
    },
    {
      name: "FileGuard",
      repo: "fileguard",
      subtitle: "File Integrity & Tampering Detection",
      category: "security",
      stack: ["Python", "Flask", "SQLite", "SHA-256"],
      summary: "Detects file tampering by comparing files against SHA-256 baselines.",
      points: [
        "Builds SHA-256 baselines of watched files and flags any modification, addition or deletion.",
        "Flask web interface with SQLite-backed history.",
      ],
    },
    {
      name: "VoteSecure",
      subtitle: "Privacy-Preserving E-Voting System",
      category: "blockchain",
      stack: ["Applied Cryptography", "Threat Modelling"],
      summary:
        "E-voting design focused on voter privacy and ballot integrity. (Cryptography course project.)",
      points: [
        "Uses cryptographic techniques to keep ballots secret while keeping the tally verifiable.",
        "Threat model covers what an attacker or a curious administrator could learn or tamper with, and how the design resists it.",
      ],
    },
    {
      name: "MatchForge",
      subtitle: "Secure Matchmaking Backend",
      category: "software",
      repo: "MatchForge",
      stack: ["Java 21", "Spring Boot", "Spring Security", "PostgreSQL", "JWT", "Docker"],
      summary: "REST backend with JWT auth, role-based access control and concurrency-safe operations.",
      points: [
        "JWT authentication, BCrypt hashing and role-based access control (player/admin) that locks down admin and diagnostic endpoints.",
        "Pessimistic locking and optimistic versioning for concurrency safety.",
        "Testcontainers integration tests, Flyway migrations and a GitHub Actions CI pipeline.",
      ],
    },
    {
      name: "ModelOps",
      subtitle: "Autonomous ML Incident Investigation",
      category: "ai-iot",
      repo: "ModelOps",
      stack: ["Python", "FastAPI", "MLflow", "React", "MCP"],
      summary: "Monitors ML models, detects incidents and runs evidence-backed investigations with human approval.",
      points: [
        "ML monitoring with automatic incident detection and deduplication.",
        "Evidence-backed investigation and a human-approved recovery workflow.",
        "In progress: live recovery gated on an external approval service.",
      ],
    },
    {
      name: "Retensa",
      repo: "retensa",
      subtitle: "AI Customer Churn Prediction",
      category: "ai-iot",
      stack: ["XGBoost", "SHAP", "FastAPI", "React"],
      summary: "Team project predicting customer churn with explainable model output.",
      points: [
        "XGBoost churn model with SHAP explanations of why each customer is at risk.",
        "FastAPI backend and React dashboard.",
      ],
    },
    {
      name: "RepuChain",
      repo: "campus-reputation",
      subtitle: "Blockchain Campus Reputation System",
      category: "blockchain",
      stack: ["Solidity", "Ethereum (Sepolia)", "Web3"],
      summary: "Tamper-resistant, on-chain records for campus reputation. Presented at an internship review.",
      points: [
        "Records and verifies reputation on-chain so entries can't be quietly edited.",
        "Alongside it: deployed ERC-20, ERC-721 and certificate-verification contracts to Sepolia.",
      ],
    },
    {
      name: "Memoraid",
      subtitle: "Smart Assistive Wearable",
      category: "ai-iot",
      stack: ["Raspberry Pi", "Arduino", "Computer Vision", "IoT"],
      summary: "Wearable for people with cognitive impairments, built during my Robotics & IoT internship.",
      points: [
        "Facial recognition, voice assistance, GPS tracking and fall detection.",
        "Medication reminders and real-time caregiver monitoring.",
      ],
    },
    {
      name: "SmartPrint & TEDxGCET",
      repo: "TEDX_WEBSITE",
      subtitle: "Full-Stack Web Platforms",
      category: "software",
      stack: ["Next.js", "FastAPI", "Raspberry Pi"],
      summary: "A self-service printing kiosk platform and an event platform for TEDxGCET.",
      points: [
        "SmartPrint: cloud-based self-service printing with a Raspberry Pi kiosk.",
        "TEDxGCET: public site, admin dashboard and CMS.",
      ],
    },
  ],

  skills: [
    {
      group: "Security & Networking",
      items: ["Nmap", "Wireshark", "Scapy", "Linux", "Traffic Analysis", "Threat Modelling", "Applied Cryptography", "Secure Coding", "JWT / Auth", "AWS VPC & IAM"],
    },
    { group: "Languages", items: ["Python", "Java", "C", "SQL", "JavaScript", "TypeScript", "Solidity"] },
    {
      group: "Backend & Data",
      items: ["FastAPI", "Flask", "Spring Boot", "PostgreSQL", "SQLite", "SQLAlchemy", "MLflow"],
    },
    {
      group: "Frontend & Tooling",
      items: ["React", "Next.js", "Docker", "Git", "GitHub Actions", "pytest", "JUnit", "Testcontainers"],
    },
    { group: "Hardware", items: ["Raspberry Pi", "Arduino", "IoT Sensors"] },
  ],

  timeline: [
    {
      when: "2024 to 2028",
      title: "B.Tech, CSE (Cyber Security)",
      org: "Geethanjali College of Engineering & Technology",
      detail: "CGPA 7.7/10 · Cryptography, Computer Networks, Operating Systems, Databases",
    },
    {
      when: "May to Jun 2024",
      title: "Robotics & IoT Intern",
      org: "Brainovision",
      detail: "Built Arduino and Raspberry Pi prototypes, including the Memoraid assistive wearable.",
    },
    {
      when: "Bootcamp",
      title: "Blockchain / Web3 Bootcamp",
      org: "ApexDevs",
      detail: "Hands-on smart-contract and dApp development.",
    },
    {
      when: "2010 to 2024",
      title: "Schooling",
      org: "Cal Public School, Hyderabad",
      detail: "Grade 12: 81%",
    },
  ],

  achievements: [
    { icon: "🥈", lucide: "trophy", title: "2nd Place · Inception CTF", detail: "VIT Bhopal" },
    { icon: "🥈", lucide: "trophy", title: "2nd Place · HackZero CTF", detail: "VIT Bhopal" },
    { icon: "🛡️", lucide: "shield-check", title: "Top 8% on TryHackMe", detail: "64+ practical labs completed" },
  ],

  certifications: [
    "Google Cybersecurity Professional Certificate",
    "TryHackMe Pre Security",
    "TryHackMe Cyber Security 101",
    "ApexDevs Blockchain Bootcamp",
    "Robotics & IoT Internship (Brainovision)",
  ],
};
