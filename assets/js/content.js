/**
 * DEFAULT SITE CONTENT
 * Everything visitors see comes from here until the Studio (admin.html)
 * publishes an edited copy. Keep facts accurate: this is a public record.
 */
window.DEFAULT_PORTFOLIO_DATA = {
  profile: {
    fullName: "Md. Iktadarul Hoque",
    shortName: "Iktadarul",
    monogram: "IH",
    role: "Management Trainee Officer, Commercial",
    company: "Baly Trade Link · Step Group",
    statusPill: "Now: MTO, Commercial at Baly Trade Link, Step Group",
    heroTitleMain: "Every shipment starts as a promise.",
    heroTitleItalic: "I make sure it's kept.",
    heroLead:
      "I'm Iktadarul Hoque, a commercial and supply chain professional in Chattogram. I run the paperwork that trade depends on: Proforma Invoices, LC and RTGS settlements, Mushak 6.3 and 6.10 VAT compliance, and the Tally ledger that ties it all together.",
    portraitUrl: "assets/iktadarul-portrait.jpg",
    email: "mdiktadarulhoque@gmail.com",
    phone: "+880 1814-232557",
    facebookUrl: "https://www.facebook.com/iktadaarr",
    currentCity: "Chandgaon, Chattogram",
    hometown: "Brahmanbaria, Bangladesh",
    timezone: "Asia/Dhaka"
  },

  stats: [
    { value: 3, label: "Cities that shaped the work: Brahmanbaria, Dhaka, Chattogram" },
    { value: 3, label: "Industries worked in: banking, fintech and trade" },
    { value: 2, label: "Degrees: BBA in HRM and MBA in Supply Chain" },
    { value: 3.53, decimals: 2, label: "MBA CGPA in Supply Chain Management, UCTC" }
  ],

  expertise: [
    "Proforma Invoices",
    "Letters of Credit",
    "RTGS Settlement",
    "Mushak 6.3",
    "Mushak 6.10",
    "Tally ERP",
    "Delivery Challans",
    "Supply Chain Strategy",
    "People Operations",
    "Digital Finance"
  ],

  about: {
    title: "Trade is a chain of promises.",
    titleItalic: "Each one needs a record.",
    paragraphs: [
      "Most people see supply chains as trucks, warehouses and ports. From the commercial desk I see the paperwork that sits between them. A Proforma Invoice sets the terms. A Letter of Credit secures the payment. A Mushak 6.3 makes the sale lawful. A Tally entry makes it permanent.",
      "I came to this work by an unusual route: a science background in Brahmanbaria, Human Resource Management at AIUB, digital service at bKash, and a Supply Chain MBA in Chattogram. That route taught me that systems move goods, but people move systems. My work sits where the two meet."
    ]
  },

  principles: [
    {
      quote: "Paper is the first handshake.",
      text: "When the PI, challan and invoice line up perfectly, a client trusts you before a single carton reaches their gate. Documentation is customer service."
    },
    {
      quote: "Precision is a form of respect.",
      text: "One mismatched figure on an invoice or one late RTGS advice can stall a whole delivery chain. Getting it right the first time is how I respect everyone downstream."
    },
    {
      quote: "Systems move goods. People move systems.",
      text: "An HR degree and a Supply Chain MBA taught me the same lesson from two directions: every link in the chain is a person doing their part well."
    },
    {
      quote: "Leave every desk better than you found it.",
      text: "A faster index, a clearer three-line email, a cleaner archive. Creativity at work usually looks like small systems that save the next person an hour."
    }
  ],

  nextChapter: {
    title: "The next chapter:",
    titleItalic: "from one desk to whole operations.",
    lead:
      "The goal is scale: take the discipline of one commercial desk and help whole teams work that way, across trade, compliance and the people who run them.",
    goals: [
      {
        title: "Lead commercial and supply chain operations",
        text: "Own the full trade cycle, from the first Proforma Invoice to the final reconciliation."
      },
      {
        title: "Make compliance easy to follow",
        text: "Build cleaner VAT, LC and documentation systems so teams spend less time chasing paper."
      },
      {
        title: "Bring people into the process",
        text: "Use an HR foundation to build teams that understand, and own, their link in the chain."
      },
      {
        title: "Write it all down",
        text: "Publish what I learn, so the next trainee starts further ahead than I did."
      }
    ]
  },

  origins: [
    {
      step: "Chapter 01",
      city: "Brahmanbaria",
      subtitle: "Science foundation and first steps in banking",
      description:
        "Born and raised in Brahmanbaria. Studied in the Science Group at Bangladesh Gas Fields School & College (SSC GPA 4.94 out of 5.00), and later came home for a banking internship at United Commercial Bank's Court Road Branch.",
      highlight: "SSC GPA 4.94 · UCB Court Road Branch"
    },
    {
      step: "Chapter 02",
      city: "Dhaka",
      subtitle: "University leadership and fintech at scale",
      description:
        "Completed HSC at Cambrian College (GPA 4.92 out of 5.00) and a BBA in Human Resource Management at AIUB, where he was recognised for leadership at the Business Plan Exhibition. Then joined bKash's digital service team, where operations serve millions of people every day.",
      highlight: "AIUB BBA (HRM) · bKash Digital Service"
    },
    {
      step: "Chapter 03",
      city: "Chattogram",
      subtitle: "Supply Chain MBA and commercial trade",
      description:
        "Earned an MBA in Supply Chain Management at the University of Creative Technology Chittagong (CGPA 3.53 out of 4.00). Joined Baly Trade Link, Step Group as Management Trainee Officer, responsible for VAT, LC/RTGS and commercial execution in the country's busiest port city.",
      highlight: "UCTC MBA (SCM) · Step Group MTO"
    }
  ],

  vatWorkflow: [
    {
      id: "step-pi",
      stepLabel: "Initiation",
      shortTitle: "Proforma Invoice",
      badge: "PI & client order",
      summary: "Draft the PI, send it to the client and confirm the order specifications.",
      details:
        "Every commercial cycle starts here. Prepare and send a formal Proforma Invoice by official email, answer buyer questions quickly, and agree delivery timelines before any goods move.",
      why: "Nothing moves until the buyer agrees the terms on a Proforma Invoice.",
      docRows: ["Buyer", "Item & quantity", "Unit price", "Delivery terms"]
    },
    {
      id: "step-lc",
      stepLabel: "Settlement",
      shortTitle: "LC & RTGS",
      badge: "Trade finance",
      summary: "Follow up on Letter of Credit and RTGS payments, including official bank visits.",
      details:
        "Track customer payments arriving by Letter of Credit (LC) or Real-Time Gross Settlement (RTGS). Help the Commercial Department assemble complete LC document sets and handle official bank visits.",
      why: "Payment must be confirmed by LC or RTGS before any tax document can be issued.",
      docRows: ["LC number", "Issuing bank", "Amount", "RTGS reference"]
    },
    {
      id: "step-vat",
      stepLabel: "Tax compliance",
      shortTitle: "Mushak 6.3 & 6.10",
      badge: "Statutory VAT",
      summary: "Issue Mushak 6.3 VAT invoices and keep Mushak 6.10 high-value disclosures.",
      details:
        "Once payment is confirmed, issue the Mushak 6.3 VAT invoice and keep Mushak 6.10 records in line with national VAT rules and audit standards.",
      why: "Mushak 6.3 is issued only after the payment is confirmed.",
      docRows: ["BIN", "Taxable value", "VAT", "Mushak ref."]
    },
    {
      id: "step-tally",
      stepLabel: "Dispatch & ERP",
      shortTitle: "Challan, Tally & archive",
      badge: "ERP & records",
      summary: "Generate the delivery challan and sales invoice, post to Tally, and archive the file.",
      details:
        "Prepare accurate Delivery Challans and Sales Invoices for on-time dispatch, record entries in Tally according to company SOPs, and scan and index every physical and digital record.",
      why: "Dispatch and the ERP entry close the loop, so they always come last.",
      docRows: ["Challan no.", "Vehicle", "Tally voucher", "Archive index"]
    }
  ],

  experiences: [
    {
      id: "exp-step",
      featured: true,
      company: "Baly Trade Link · Step Group",
      role: "Management Trainee Officer (MTO)",
      period: "April 2026 – Present",
      note: "Probation completed October 2026",
      location: "Chattogram, Bangladesh",
      summary:
        "Runs day-to-day commercial operations: statutory VAT compliance (Mushak 6.3 and 6.10), LC and RTGS trade-finance documentation, invoicing and Tally ERP workflows.",
      bullets: [
        "Prepares and maintains Mushak 6.3 and 6.10 VAT documents in full statutory compliance.",
        "Follows up LC and RTGS customer payments, then issues Mushak 6.3 and compiles complete LC document sets.",
        "Issues Proforma Invoices, Delivery Challans and commercial invoices accurately and on schedule.",
        "Records commercial entries in Tally and handles official bank visits and client correspondence."
      ]
    },
    {
      id: "exp-bkash",
      featured: false,
      company: "bKash Limited",
      role: "Executive, Digital Service",
      period: "Dec 2023 – Mar 2024",
      location: "Mohakhali, Dhaka",
      summary:
        "Handled digital customer onboarding, verification compliance and service operations at Bangladesh's largest mobile financial service provider.",
      bullets: [
        "Kept verification accurate while meeting SLA turnaround times across daily digital service work.",
        "Worked with cross-functional operations teams at the Mohakhali headquarters."
      ]
    },
    {
      id: "exp-ucb",
      featured: false,
      company: "United Commercial Bank Limited (UCB)",
      role: "Banking Intern",
      period: "May 2023 – Aug 2023",
      location: "Court Road Branch, Brahmanbaria",
      summary:
        "Frontline experience of branch banking operations, customer account servicing and institutional record-keeping.",
      bullets: [
        "Supported general banking desks with client queries, account documentation and filing.",
        "Commended by branch leadership for discipline, teamwork and professionalism."
      ]
    }
  ],

  education: [
    {
      degree: "MBA, Supply Chain Management",
      institution: "University of Creative Technology Chittagong (UCTC)",
      year: "2025",
      result: "CGPA 3.53 / 4.00"
    },
    {
      degree: "BBA, Human Resource Management",
      institution: "American International University-Bangladesh (AIUB)",
      year: "2023",
      result: "CGPA 3.35 / 4.00"
    },
    {
      degree: "HSC, Science",
      institution: "Cambrian College, Dhaka",
      year: "2016",
      result: "GPA 4.92 / 5.00"
    },
    {
      degree: "SSC, Science",
      institution: "Bangladesh Gas Fields School & College, Brahmanbaria",
      year: "2014",
      result: "GPA 4.94 / 5.00"
    }
  ],

  skills: [
    {
      group: "Trade & compliance",
      items: ["Mushak 6.3 VAT invoices", "Mushak 6.10 disclosures", "LC documentation", "RTGS payment follow-up", "Proforma Invoices", "Delivery Challans", "Sales invoicing"]
    },
    {
      group: "Finance & systems",
      items: ["Tally ERP", "Bank liaison", "Records scanning & indexing", "Digital onboarding", "Verification compliance", "Branch banking operations"]
    },
    {
      group: "People & communication",
      items: ["Human Resource Management", "Client correspondence", "Cross-functional teamwork", "Business plan pitching", "Written reflection"]
    }
  ],

  leadership: [
    {
      id: "lead-1",
      tag: "Recognition · AIUB",
      title: "Business Plan Exhibition, Fall 2022–23",
      description:
        "Certificate of Recognition from AIUB's Faculty of Business Administration for leadership, venture modelling and team presentation.",
      verifyUrl: ""
    },
    {
      id: "lead-2",
      tag: "Verified credential · Coursera",
      title: "COVID-19: What You Need to Know",
      description: "Completed with a verified certificate (ID: ZEPRZJSXRWVK), covering public health and organisational resilience.",
      verifyUrl: "https://coursera.org/verify/ZEPRZJSXRWVK"
    }
  ],

  /* Journal categories. New categories typed in the Studio appear automatically
     with a generated colour; add them here to give them a colour and blurb. */
  categories: [
    { name: "Supply Chain & Trade", color: "#d4af6a", blurb: "LC, VAT, invoicing and how goods actually move." },
    { name: "Career & Leadership", color: "#6fb3ad", blurb: "Lessons from three cities and three industries." },
    { name: "Finance & Banking", color: "#7ea6f0", blurb: "Settlements, banking discipline and money in motion." },
    { name: "Technology & Fintech", color: "#a48df0", blurb: "Digital finance, ERP and the tools behind the work." },
    { name: "Books & Learning", color: "#e0928a", blurb: "What I'm reading, studying and still figuring out." },
    { name: "Creative & Personal", color: "#e58fb6", blurb: "Curiosity, craft and life outside the office." },
    { name: "Travel & Places", color: "#8cc49a", blurb: "Brahmanbaria, Dhaka, Chattogram and beyond." },
    { name: "Reflections", color: "#c9b48a", blurb: "Notes on discipline, purpose and growing up at work." }
  ],

  blogs: [
    {
      id: "post-commercial-desk",
      featured: true,
      title: "Behind the Commercial Desk: Mastering Mushak 6.3, LC and RTGS Without Losing the Human Touch",
      category: "Supply Chain & Trade",
      date: "October 18, 2026",
      readTime: "4 min read",
      likes: 48,
      status: "published",
      pullQuote: "Accurate commercial documentation is never just paperwork. It is how a company shows a client it can be trusted.",
      excerpt:
        "In commercial operations, one mismatched figure on a Proforma Invoice or one late RTGS advice can stall a whole delivery chain. Here is what six months at Step Group taught me.",
      content: [
        "When you move from a university lecture hall into a live commercial department, you quickly learn that supply chain management is not a diagram of warehouses and trucks. It is a living chain of documents, statutory compliance and personal accountability.",
        "During my probation as a Management Trainee Officer at Baly Trade Link, Step Group, my day revolved around the point where finance, taxation and customer fulfilment meet. Whether I was preparing Mushak 6.3 and 6.10 VAT records or reconciling payments arriving by Letter of Credit and RTGS, precision was never optional.",
        "## Documentation is customer service",
        "One of the most valuable lessons I have learned is that documentation is a form of customer service. When the Proforma Invoice, Delivery Challan and commercial invoice line up, and when bank visits and email updates happen before anyone has to ask, clients experience reliability before a single carton reaches their gate.",
        "Combine Tally discipline with clear, considerate communication and routine paperwork starts to move the business forward."
      ]
    },
    {
      id: "post-three-cities",
      title: "From Brahmanbaria to Dhaka and Chattogram: Why Pairing HR with Supply Chain Changed How I Think",
      category: "Career & Leadership",
      date: "August 09, 2026",
      readTime: "5 min read",
      likes: 64,
      status: "published",
      pullQuote: "Systems move goods and rules protect companies, but motivated people drive every link in the chain.",
      excerpt:
        "People often ask why I paired a BBA in Human Resource Management with an MBA in Supply Chain Management. Across three cities and three industries, that combination became my edge.",
      content: [
        "My journey began in Brahmanbaria, where studying science at Bangladesh Gas Fields School & College taught me structured problem-solving, and an internship at United Commercial Bank introduced me to the discipline of institutional banking.",
        "Moving to Dhaka for Cambrian College and then American International University-Bangladesh widened my horizon. Majoring in Human Resource Management, and presenting at the AIUB Business Plan Exhibition, taught me how organisations align teams and turn ideas into shared work.",
        "## Scale, then the port",
        "At bKash in Mohakhali, as an Executive in Digital Service, I saw how technology and disciplined process can serve millions of people every day.",
        "Moving to Chattogram, the commercial heart of Bangladesh, for an MBA in Supply Chain Management at UCTC completed the picture. Systems move goods and compliance protects organisations, but people drive every link in the chain."
      ]
    },
    {
      id: "post-creative-discipline",
      title: "Notes on Curiosity, Campus Exhibitions and Creative Discipline Outside the Office",
      category: "Creative & Personal",
      date: "June 22, 2026",
      readTime: "3 min read",
      likes: 39,
      status: "published",
      pullQuote: "At work, creativity often looks like turning a chaotic archive into a simple system, or writing an email that solves a problem in three lines.",
      excerpt:
        "A rigorous corporate job doesn't have to switch off curiosity. From business exhibition concepts to reflective essays, creativity makes everyday problem-solving sharper.",
      content: [
        "There is an old myth that commercial and finance roles only need mechanical thinking. In reality, some of the best improvements come from creative framing: how could this archive be indexed faster? How could this client email say in three sentences what usually takes ten? How could this business plan tell a better story?",
        "During the Fall 2022–23 Business Plan Exhibition at AIUB, building a venture concept from scratch reminded me how energising it is to combine numbers with visual storytelling and an understanding of people.",
        "This journal is where I record those connections: reflections on career growth, the craft of commercial trade, and the everyday observations that keep work meaningful."
      ]
    }
  ],

  inquiries: []
};
