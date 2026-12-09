export const DEFAULT_CLEANING_SERVICES = [
  {
    slug: "residential-cleaning",
    title: "Residential Cleaning",
    badge: "Homes & Villas",
    tagline: "Zero-mineral < 30 PPM pure water wash built for home & bungalow solar roofs",
    shortDesc: "Spotless pure-water panel wash for bungalows, villas & society rooftops",
    description:
      "Hard borewell water permanently bakes chalky calcium and magnesium rings onto residential solar glass. SolarShineX arrives with containerized 3-stage RO+DI soft water (< 30 PPM TDS) and feather-soft split nylon brushes to remove dust, pigeon droppings, and urban soot — restoring up to +30% home generation while preserving factory anti-reflective glass coatings.",
    duration: "45 - 60 Mins",
    isFeatured: true,
    coverImageUrl:
      "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572512/solarshinex/services/residential-cleaning-cover.jpg",
    coverImagePublicId: "solarshinex/services/residential-cleaning-cover",
    heroTitle: "Residential Solar Panel Cleaning",
    heroSubtitle:
      "Safe < 30 PPM demineralized water precision cleaning that keeps home rooftop panels spotless, cool, and 100% OEM warranty compliant.",
    heroVideoUrl: "/videos/solar-cleaning.mp4",
    warrantyText: "7-Day Spotless Glass Guarantee • Zero Borewell Scaling",
    icon: "Droplets",
    iconColor: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/20",
    features: JSON.stringify([
      "< 30 PPM Pure RO+DI Water Wash",
      "Anti-Scratch Hydrophobic Nylon Brush",
      "Before & After WhatsApp Proof Photos",
    ]),
    proceduresJson: JSON.stringify([
      "Live digital TDS water purity reading shown to homeowner (< 30 PPM)",
      "Low-pressure pure-water pre-soak to soften dried bird crust & pollen",
      "Gentle telescopic nylon bristle agitation across cell frames & corners",
      "Streak-free demineralized rinse leaving zero mineral water marks",
      "Roof area wash-down & instant WhatsApp before/after report",
    ]),
    benefitsJson: JSON.stringify([
      "Boosts monthly residential solar kWh generation by +18% to +30%",
      "Eliminates harsh borewell scale that clouds toughened solar glass",
      "100% safe for Mono-PERC, Bifacial & TOPCon factory AR coatings",
      "Zero mess or soap runoff across bungalow terraces & tiles",
    ]),
    sectionsJson: JSON.stringify([
      {
        title: "Containerized AquaPure RO+DI Unit",
        subtitle: "Mixed-Bed Deionized Purity On Your Driveway",
        description:
          "We never connect a garden hose to your solar array. Every dispatch carries freshly purified < 30 PPM deionized water so zero mineral rings dry under the Gujarat sun.",
        imageUrl:
          "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572512/solarshinex/services/residential-cleaning-cover.jpg",
        videoUrl: "/videos/solar-cleaning.mp4",
        points: ["Digital TDS Verification", "Zero Detergent Needed", "AR Glass Safe"],
        specs: [
          { label: "Water TDS", value: "< 30 PPM" },
          { label: "Glass Transmission", value: "99.4% Restored" },
        ],
      },
      {
        title: "Feather-Soft Split-Tip Bristle Wash",
        subtitle: "Zero Micro-Scratches On Residential Panels",
        description:
          "Household wipers and hard brushes scratch anti-reflective layers over time. Our water-fed carbon poles glide effortlessly over elevated pergola and sloped bungalow roofs.",
        imageUrl: "/images/hero/01-soft-water.jpg",
        points: ["No Metal Edges", "No Roof Tile Damage", "Full Corner Flush"],
        specs: [
          { label: "Abrasion Risk", value: "0.0% Safe" },
          { label: "Average Time", value: "45 - 60 Mins" },
        ],
      },
    ]),
    packagesJson: JSON.stringify([
      {
        title: "1 - 5 kW Home Plan",
        price: "₹699",
        duration: "Standard Residential",
        recommended: false,
        features: [
          "< 30 PPM RO+DI Soft Water Rinse",
          "Anti-Scratch Soft Nylon Brush Clean",
          "Before & After WhatsApp Photo Log",
        ],
      },
      {
        title: "6 - 12 kW Villa Deep Clean",
        price: "₹1,199",
        duration: "Most Popular for Villas",
        recommended: true,
        features: [
          "Two-Stage Deionized Pure Jet Wash",
          "Bird-Dropping & Edge Frame Scrub",
          "Terrace Drain Rinse & Digital Report",
        ],
      },
      {
        title: "Society / Twin Bungalow Pack",
        price: "₹2,199",
        duration: "13 - 25 kW Array",
        recommended: false,
        features: [
          "Dedicated Multi-Technician Crew",
          "High-Reach Telescopic Pergola Wash",
          "Per-Home Proof Summary Certificate",
        ],
      },
    ]),
    faqsJson: JSON.stringify([
      {
        question: "Do you use our home tap water?",
        answer:
          "No. Borewell or tap water leaves mineral scaling. SolarShineX brings certified < 30 PPM RO+DI demineralized water for spotless evaporation.",
      },
      {
        question: "Best time to schedule residential cleaning?",
        answer:
          "Early morning (07:00 AM – 10:30 AM) or late afternoon so cool glass prevents thermal shock.",
      },
    ]),
    price: 699,
    isActive: true,
    order: 1,
  },
  {
    slug: "commercial-cleaning",
    title: "Commercial Cleaning",
    badge: "Malls & Showrooms",
    tagline: "High-output solar array cleaning for malls, hotels, showrooms & commercial hubs",
    shortDesc: "Rapid pure-water cleaning for commercial rooftops, complexes & carports",
    description:
      "Commercial properties rely on solar power to slash daytime peak electricity tariffs. Roadside exhaust, AC cooling-tower mist, and pigeon nesting rapidly drop commercial kW yield by 22%+. Our commercial crews deploy dual-feed RO tankers and motorized rotary brushes outside peak business hours.",
    duration: "90 - 120 Mins",
    isFeatured: true,
    coverImageUrl:
      "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572514/solarshinex/services/commercial-cleaning-cover.jpg",
    coverImagePublicId: "solarshinex/services/commercial-cleaning-cover",
    heroTitle: "Commercial Rooftop Solar Cleaning",
    heroSubtitle:
      "Minimize commercial daytime grid bills with scheduled low-TDS mechanized solar array washing.",
    heroVideoUrl: "/videos/solar-cleaning.mp4",
    warrantyText: "Zero Business Disruption Guarantee • GST Invoice Included",
    icon: "Sun",
    iconColor: "text-amber-400",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/20",
    features: JSON.stringify([
      "Dual-Feed Rotary Brush Array Wash",
      "Off-Peak / Weekend Flexible Slots",
      "Commercial GST Billing & Proof Audit",
    ]),
    proceduresJson: JSON.stringify([
      "Rooftop safety perimeter briefing & parapet anchor verification",
      "AC exhaust & greasy road-soot pre-treatment on solar glass",
      "Motorized rotary pure-water brush sweep across array strings",
      "Spotless < 30 PPM deionized cascade rinse",
      "Before/after photo proof & downloadable service completion sheet",
    ]),
    benefitsJson: JSON.stringify([
      "Recovers commercial peak-hour tariff savings immediately",
      "Clears greasy highway exhaust and cooling-tower mineral haze",
      "Zero interference with showroom, hotel, or retail parking flow",
      "Complete documented maintenance log for facility managers",
    ]),
    sectionsJson: JSON.stringify([
      {
        title: "Dual-Feed Motorized Brush System",
        subtitle: "High Coverage Speed For Commercial Roofs",
        description:
          "Synchronized twin-brush heads scrub up to 400 panels per hour using gentle pure water flow — cutting commercial rooftop downtime in half.",
        imageUrl:
          "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572514/solarshinex/services/commercial-cleaning-cover.jpg",
        videoUrl: "/videos/solar-cleaning.mp4",
        points: ["Dual Pure-Water Feeds", "Soft Micro-Nylon Bristles", "Fast String Turnaround"],
        specs: [
          { label: "Coverage Speed", value: "350+ Panels / Hr" },
          { label: "Yield Gain", value: "+20% to +28%" },
        ],
      },
      {
        title: "Carport & Canopy Access Precision",
        subtitle: "Zero Ladder Scuffs Or Fascia Risk",
        description:
          "Non-conductive telescoping carbon extensions reach elevated solar carports and complex canopies cleanly from safe stabilized platforms.",
        imageUrl: "/images/hero/05-solarshinex.jpg",
        points: ["Parking Bay Friendly", "Zero Drip Runoff", "Night/Dawn Option"],
        specs: [
          { label: "Max Reach", value: "35 Ft Carbon Pole" },
          { label: "Billing", value: "100% GST Ready" },
        ],
      },
    ]),
    packagesJson: JSON.stringify([
      {
        title: "Compact Commercial (25 - 50 kW)",
        price: "₹1,999",
        duration: "Showrooms & Plazas",
        recommended: false,
        features: [
          "Pure RO+DI Array Wash",
          "Bird Crust & Exhaust Degreasing",
          "Digital Proof Photo Archive",
        ],
      },
      {
        title: "Mid-Scale Complex (51 - 100 kW)",
        price: "₹3,799",
        duration: "Recommended Commercial",
        recommended: true,
        features: [
          "Dual Rotary Brush Mechanized Wash",
          "Priority Early-Morning Execution",
          "Monthly Comparison Log & GST Invoice",
        ],
      },
      {
        title: "Mega Mall / Hotel (100+ kW)",
        price: "₹6,999",
        duration: "Custom Large Campus",
        recommended: false,
        features: [
          "Full Mobile AquaPure Tanker Support",
          "EN-361 Harnessed Safety Crew",
          "Dedicated Facility Manager Reporting",
        ],
      },
    ]),
    faqsJson: JSON.stringify([
      {
        question: "Can cleaning happen early morning before customers arrive?",
        answer:
          "Yes, commercial dispatches routinely start at 06:30 AM so work completes before opening hours.",
      },
      {
        question: "Do you provide GST tax invoices for corporate accounts?",
        answer:
          "Yes, every commercial service includes itemized GST invoicing and downloadable proof logs.",
      },
    ]),
    price: 1999,
    isActive: true,
    order: 2,
  },
  {
    slug: "office-cleaning",
    title: "Office Cleaning",
    badge: "IT Parks & Corporate",
    tagline: "Silent, zero-disruption solar array care for offices, IT campuses & co-working roofs",
    shortDesc: "Quiet corporate rooftop solar cleaning with digital green ESG reporting",
    description:
      "Modern corporate offices and IT towers operate net-zero solar targets directly overhead. SolarShineX executes ultra-quiet pure-water cleaning across multi-storey office terraces without disturbing conference calls, HVAC bays, or employee parking.",
    duration: "2 - 3 Hours",
    isFeatured: false,
    coverImageUrl:
      "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572519/solarshinex/services/office-cleaning-cover.jpg",
    coverImagePublicId: "solarshinex/services/office-cleaning-cover",
    heroTitle: "Corporate Office Solar Cleaning",
    heroSubtitle:
      "Whisper-quiet rooftop solar maintenance designed for corporate towers, IT parks, and modern office campuses.",
    heroVideoUrl: "/videos/solar-aerial.mp4",
    warrantyText: "Corporate Safety Permit Compliant • ESG Clean-Yield Log",
    icon: "Sparkles",
    iconColor: "text-amber-300",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/20",
    features: JSON.stringify([
      "Low-Noise Pure-Water Pump Operations",
      "Weekend & Before-Office Scheduling",
      "Admin Portal & PDF Completion Proof",
    ]),
    proceduresJson: JSON.stringify([
      "Facility security check-in & terrace permit clearance",
      "Isolated water line routing protecting terrace waterproofing",
      "Pure < 30 PPM water spray & microfiber bristle sweep",
      "Spotless frame corner flush to prevent algae buildup",
      "Before/after gallery uploaded directly to corporate account",
    ]),
    benefitsJson: JSON.stringify([
      "Maximizes corporate ESG clean-energy generation credits",
      "Quiet electric pump units — zero noisy diesel compressors",
      "Prevents moss & damp streaking along office facade glass",
      "Seamless recurring scheduling via My Bookings portal",
    ]),
    sectionsJson: JSON.stringify([
      {
        title: "Silent Electric Pumping System",
        subtitle: "Zero Acoustic Disturbance Over Workspaces",
        description:
          "Unlike loud petrol washers that echo through top-floor boardrooms, our whisper-quiet electric pure-water rigs work unnoticed during active office hours.",
        imageUrl:
          "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572519/solarshinex/services/office-cleaning-cover.jpg",
        videoUrl: "/videos/solar-aerial.mp4",
        points: ["Zero Exhaust Fumes", "Weekend / Dawn Ready", "HSE Crew Badged"],
        specs: [
          { label: "Pump Noise", value: "< 52 dB Quiet" },
          { label: "Water Recovery", value: "Pure Evaporation" },
        ],
      },
      {
        title: "ESG Sustainability Proof Archive",
        subtitle: "Audit-Ready Green Maintenance Records",
        description:
          "Facility teams receive clean timestamped proof and TDS logs ready for ISO 14001 and annual corporate sustainability disclosures.",
        imageUrl: "/images/hero/07-solarshinex.jpg",
        points: ["Digital Certificates", "GST Billing", "Multi-Branch Support"],
        specs: [
          { label: "Turnaround Proof", value: "Same Day" },
          { label: "Portal Access", value: "24/7 Live" },
        ],
      },
    ]),
    packagesJson: JSON.stringify([
      {
        title: "Boutique Office (15 - 40 kW)",
        price: "₹2,499",
        duration: "Standard Office Roof",
        recommended: false,
        features: [
          "Quiet Pure-Water Terrace Wash",
          "Before/After Visual Certificate",
          "Weekend Slot Availability",
        ],
      },
      {
        title: "Corporate Tower (41 - 100 kW)",
        price: "₹4,499",
        duration: "Most Chosen Corporate",
        recommended: true,
        features: [
          "Extended Carbon Reach Across Raised Frames",
          "Anti-Algae Edge Flush",
          "Priority Facility Coordinator Support",
        ],
      },
      {
        title: "IT Park Campus (100+ kW)",
        price: "₹8,499",
        duration: "Multi-Block Array",
        recommended: false,
        features: [
          "Dedicated Multi-Crew Deployment",
          "Custom Safety Permit Compliance",
          "Quarterly / Monthly Schedule Lock",
        ],
      },
    ]),
    faqsJson: JSON.stringify([
      {
        question: "Can cleaning be scheduled only on Sundays?",
        answer:
          "Yes, corporate office campuses can lock Saturday/Sunday exclusive slots with zero weekday footfall.",
      },
    ]),
    price: 2499,
    isActive: true,
    order: 3,
  },
  {
    slug: "hospital-cleaning",
    title: "Hospital Cleaning",
    badge: "Healthcare Campuses",
    tagline: "Zero-chemical, silent, hygiene-strict solar panel cleaning for hospitals & clinics",
    shortDesc: "Whisper-quiet, chemical-free dawn solar wash built for healthcare facilities",
    description:
      "Hospitals run critical 24x7 medical loads and demand peak reliability with zero chemical fumes or disturbance to patient wards. Our healthcare solar division cleans hospital rooftops silently using 100% pure demineralized water (< 30 PPM) with zero soaps, zero runoff toxins, and strict sterile-zone protocols.",
    duration: "Silent Dawn Window",
    isFeatured: false,
    coverImageUrl:
      "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572521/solarshinex/services/hospital-cleaning-cover.jpg",
    coverImagePublicId: "solarshinex/services/hospital-cleaning-cover",
    heroTitle: "Hospital & Healthcare Solar Cleaning",
    heroSubtitle:
      "100% chemical-free, ultra-silent dawn solar maintenance engineered for hospitals and medical campuses.",
    heroVideoUrl: "/videos/solar-cleaning.mp4",
    warrantyText: "Zero Chemical Fumes Guarantee • Silent Healthcare Crew",
    icon: "ShieldCheck",
    iconColor: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/20",
    features: JSON.stringify([
      "100% Soap-Free & Zero Chemical Vapor",
      "Ultra-Silent Early Dawn Operation",
      "Strict Fresh-Water Hygiene Crew",
    ]),
    proceduresJson: JSON.stringify([
      "Quiet staging away from ambulance & ICU intake zones",
      "Sterile fresh RO+DI pure water lines routed cleanly",
      "Gentle soft-bristle wash eliminating city haze & bird residue",
      "Clean roof drain inspection — zero stagnated puddles",
      "Hospital estate verification & digital timestamped log",
    ]),
    benefitsJson: JSON.stringify([
      "Zero detergent smell near hospital fresh-air AHU intakes",
      "Higher daytime solar power offsets heavy HVAC chillers",
      "Respects hospital quiet-zone protocols near patient wings",
      "Eliminates avian contamination buildup on roof collectors",
    ]),
    sectionsJson: JSON.stringify([
      {
        title: "AHU-Safe Zero-Chemical Wash",
        subtitle: "100% Pure H2O Evaporation Around Air Intakes",
        description:
          "Hospital rooftops house critical fresh-air handling units. Our soap-free < 30 PPM pure water guarantees zero surfactant mist ever reaches indoor ventilation.",
        imageUrl:
          "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572521/solarshinex/services/hospital-cleaning-cover.jpg",
        videoUrl: "/videos/solar-cleaning.mp4",
        points: ["0% Harsh Detergents", "AHU Safe Process", "Anti-Bacterial Clean"],
        specs: [
          { label: "Chemical Additives", value: "0.0% Pure Water" },
          { label: "Noise Floor", value: "Silent Electric" },
        ],
      },
      {
        title: "Strict Infection-Control Roof Etiquette",
        subtitle: "Uniformed Staff & Enclosed Hose Routing",
        description:
          "Our trained healthcare cleaning team avoids patient corridors entirely, accessing rooftops via service shafts with clean PPE.",
        imageUrl: "/images/hero/06-solarshinex.jpg",
        points: ["Service Shaft Access", "Clean PPE Kit", "Zero Ward Entry"],
        specs: [
          { label: "Time Slot", value: "06:30 AM Dawn" },
          { label: "Documentation", value: "Estate Certified" },
        ],
      },
    ]),
    packagesJson: JSON.stringify([
      {
        title: "Clinic / Nursing Home (10 - 30 kW)",
        price: "₹2,999",
        duration: "2-Hour Silent Clean",
        recommended: false,
        features: [
          "100% Chemical-Free Pure Water Wash",
          "Quiet Dawn Dispatch",
          "Before/After Proof Photos",
        ],
      },
      {
        title: "Multi-Specialty Hospital (31 - 100 kW)",
        price: "₹5,499",
        duration: "Healthcare Priority Plan",
        recommended: true,
        features: [
          "AHU-Safe Zero Mist Protocol",
          "Sanitized Fresh Equipment Dedicated Set",
          "Estate Manager Digital Logbook",
        ],
      },
    ]),
    faqsJson: JSON.stringify([
      {
        question: "Do you use any cleaning chemicals or soaps near hospital AC vents?",
        answer:
          "Never. We use 100% pure demineralized water (< 30 PPM) with soft mechanical bristle agitation only.",
      },
    ]),
    price: 2999,
    isActive: true,
    order: 4,
  },
  {
    slug: "factory-cleaning",
    title: "Factory Cleaning",
    badge: "Manufacturing Units",
    tagline: "Heavy soot, oil-mist & particulate removal for manufacturing factory roofs",
    shortDesc: "Deep carbon-soot & dust extraction built for textile, pharma & metal factories",
    description:
      "Manufacturing sheds accumulate stubborn oil vapor, textile lint, foundry soot, and boiler ash that bond aggressively to solar glass and slash factory generation by up to 40%. Our trained roof-safety crews use warm/pure-water rotary scrubbers and harness lifelines to restore spotless crystal-clear glass safely.",
    duration: "3 - 5 Hours",
    isFeatured: true,
    coverImageUrl:
      "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572522/solarshinex/services/factory-cleaning-cover.jpg",
    coverImagePublicId: "solarshinex/services/factory-cleaning-cover",
    heroTitle: "Factory Rooftop Solar Cleaning",
    heroSubtitle:
      "Remove stubborn industrial soot, lint, and chimney residue from tin-shed factory solar arrays safely.",
    heroVideoUrl: "/videos/solar-aerial.mp4",
    warrantyText: "EN-361 Lifeline Safety Certified Crew • Yield Recovery Proof",
    icon: "Wrench",
    iconColor: "text-amber-400",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/20",
    features: JSON.stringify([
      "Sticky Soot & Textile Lint Removal",
      "Full EN-361 Harness Roof-Walk Safety",
      "Heavy Duty Pure-Water Rotary Scrubbing",
    ]),
    proceduresJson: JSON.stringify([
      "Tin-shed structural purlin inspection & EN-361 safety harness lock-in",
      "Dry vacuum/air sweep where heavy cement or textile lint piles up",
      "Calibrated pure-water saturation to break baked carbon-ash bonds",
      "Counter-rotating brush pass across array rows along purlin walkways",
      "High-volume < 30 PPM flush & row-by-row visual completion audit",
    ]),
    benefitsJson: JSON.stringify([
      "Reclaims +25% to +42% lost captive solar generation on sheds",
      "Eliminates baked dust ridges that permanently trap moisture at bottom edges",
      "Insured safety crew protecting fragile factory skylight sheets",
      "Fast weekend or shift-gap completion without plant stoppage",
    ]),
    sectionsJson: JSON.stringify([
      {
        title: "Tin-Shed Roof-Safe Mobility Protocol",
        subtitle: "Zero Denting Or Skylight Sheet Risk",
        description:
          "Technicians walk exclusively along steel purlin bolt lines wearing full-body harnesses and soft-sole safety boots, protecting polycarbonate skylights.",
        imageUrl:
          "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572522/solarshinex/services/factory-cleaning-cover.jpg",
        videoUrl: "/videos/solar-aerial.mp4",
        points: ["EN-361 Harnessed Team", "Purlin-Only Footing", "Zero Sheet Leakage"],
        specs: [
          { label: "Safety Compliance", value: "EN-361 Certified" },
          { label: "Recovery Gain", value: "+30% Average" },
        ],
      },
      {
        title: "Sticky Particulate & Boiler Ash Scrub",
        subtitle: "Multi-Pass Rotary Soft Bristle Extraction",
        description:
          "Ordinary spraying just smears industrial ash. Counter-rotating pure-water brushes gently break sticky soot without scratching solar glass.",
        imageUrl: "/images/hero/01-soft-water.jpg",
        points: ["High-Flow Jetting", "Frame Silt Clearing", "Edge Drain Flush"],
        specs: [
          { label: "Panel Safety", value: "0% Scratch Risk" },
          { label: "Team Size", value: "3 - 6 Specialists" },
        ],
      },
    ]),
    packagesJson: JSON.stringify([
      {
        title: "Small Shed (50 - 150 kW)",
        price: "₹4,999",
        duration: "Half-Day Deployment",
        recommended: false,
        features: [
          "Harnessed Safety Crew (3 Techs)",
          "Pure-Water Deep Soot Extraction",
          "Before/After Generation Proof Log",
        ],
      },
      {
        title: "Production Unit (151 - 400 kW)",
        price: "₹11,999",
        duration: "Recommended Factory Plan",
        recommended: true,
        features: [
          "Mechanized Rotary Brush Fleet",
          "Weekend / Off-Shift Clean Guarantee",
          "Edge Sludge Removal & GST Invoice",
        ],
      },
    ]),
    faqsJson: JSON.stringify([
      {
        question: "How do your cleaners protect fragile shed skylight sheets?",
        answer:
          "Every technician walks strictly on metal truss lines wearing EN-361 safety harnesses and lightweight aluminum catwalk planks where required.",
      },
    ]),
    price: 4999,
    isActive: true,
    order: 5,
  },
  {
    slug: "industrial-cleaning",
    title: "Industrial Cleaning",
    badge: "MW Plants & GIDC",
    tagline: "High-capacity robotic & tanker-fed solar cleaning for MW industrial estates",
    shortDesc: "Industrial GIDC estate, megawatt ground-mount & logistics park solar cleaning",
    description:
      "Large-scale industrial facilities, cold storages, and GIDC manufacturing parks operate 500 kW to Multi-MW arrays where manual bucket washing is impossible. SolarShineX deploys dedicated tanker-mounted RO rigs, semi-automated crawler scrubbers, and multi-team industrial squads to restore peak MW output fast.",
    duration: "Scheduled Plant Crew",
    isFeatured: true,
    coverImageUrl:
      "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572524/solarshinex/services/industrial-cleaning-cover.jpg",
    coverImagePublicId: "solarshinex/services/industrial-cleaning-cover",
    heroTitle: "Industrial & MW Solar Plant Cleaning",
    heroSubtitle:
      "Tanker-fed high-speed pure-water cleaning across megawatt sheds, logistics hubs, and GIDC industrial parks.",
    heroVideoUrl: "/videos/solar-aerial.mp4",
    warrantyText: "HSE Permit Certified • Dedicated Plant Account Lead",
    icon: "Award",
    iconColor: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/20",
    features: JSON.stringify([
      "Dedicated Mobile RO Tanker Fleet",
      "500 kW – Multi-MW High-Speed Squads",
      "Full HSE Safety & Plant Sign-Off",
    ]),
    proceduresJson: JSON.stringify([
      "Industrial EHS site induction, Lockout/Safety clearance & wind check",
      "Mobile high-capacity RO+DI tanker positioning & booster manifold setup",
      "Parallel string mechanized brush sweep across megawatt tables",
      "Spotless < 30 PPM pure-water final wash removing kiln/quarry dust",
      "Table-wise completion sign-off for plant operations manager",
    ]),
    benefitsJson: JSON.stringify([
      "Unlocks massive annual rupee recovery across MW-scale tariffs",
      "Eliminates hiring & managing uncertified temporary labor on roofs",
      "Zero water supply burden on plant utilities with mobile RO rigs",
      "Guaranteed cycle turnarounds aligned with monthly billing cycles",
    ]),
    sectionsJson: JSON.stringify([
      {
        title: "Megawatt Mechanized Cleaning Squads",
        subtitle: "Fast Uniform Coverage Across Giant Sheds",
        description:
          "Coordinated 6-to-12 technician teams equipped with multi-jet manifolds and rotary heads wash thousands of modules per shift safely and uniformly.",
        imageUrl:
          "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572524/solarshinex/services/industrial-cleaning-cover.jpg",
        videoUrl: "/videos/solar-aerial.mp4",
        points: ["Dedicated Water Rig", "Fast MW Cycle", "Uniform Clean Quality"],
        specs: [
          { label: "Daily Capacity", value: "Up to 1.5 MW / Day" },
          { label: "Water Purity", value: "< 30 PPM Constant" },
        ],
      },
      {
        title: "Zero Plant Operations Interruption",
        subtitle: "Self-Contained Power & Pure Water",
        description:
          "Our industrial units carry onboard water treatment, safety anchors, and high-pressure hoses — no interruption to assembly lines.",
        imageUrl: "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572522/solarshinex/services/factory-cleaning-cover.jpg",
        points: ["HSE Audited", "ESIC/Insured Staff", "SLA Cycle Timing"],
        specs: [
          { label: "Safety Record", value: "100% Zero-Incident" },
          { label: "Coverage", value: "All Gujarat GIDCs" },
        ],
      },
    ]),
    packagesJson: JSON.stringify([
      {
        title: "Industrial Estate (250 - 500 kW)",
        price: "₹9,999",
        duration: "1-Day Industrial Cycle",
        recommended: false,
        features: [
          "Mobile Pure-Water Booster Setup",
          "HSE Badged Certified Squad",
          "Pre/Post Array Proof Photos",
        ],
      },
      {
        title: "Megawatt Plant (500 kW - 2 MW)",
        price: "₹24,999",
        duration: "Recommended Industrial",
        recommended: true,
        features: [
          "Dedicated RO Tanker & Twin Rotary Rigs",
          "2-Day Full MW Turnaround",
          "Compliance Sign-Off & GST Billing",
        ],
      },
    ]),
    faqsJson: JSON.stringify([
      {
        question: "Do your industrial crews carry factory EHS documentation?",
        answer:
          "Yes, our industrial cleaning teams carry safety harnesses, PPE kits, insurance coverage, and standard site work-permit compliance.",
      },
    ]),
    price: 9999,
    isActive: true,
    order: 6,
  },
  {
    slug: "solar-amc",
    title: "Solar AMC",
    badge: "Annual Care Plans",
    tagline: "Year-round automated monthly solar cleaning so your panels never lose peak yield",
    shortDesc: "Scheduled monthly & bi-monthly pure-water cleaning contracts all year",
    description:
      "Consistent clean sunlight requires year-round discipline — especially across dusty summers, pre-monsoon winds, and post-rain mineral spotting. With a SolarShineX Annual Maintenance Contract (AMC), your rooftop gets pre-scheduled pure-water visits every month with fixed discounted pricing and priority slots.",
    duration: "12 / 24 Visits Per Year",
    isFeatured: true,
    coverImageUrl:
      "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572526/solarshinex/services/solar-amc-cover.jpg",
    coverImagePublicId: "solarshinex/services/solar-amc-cover",
    heroTitle: "Annual Solar Cleaning Contract (AMC)",
    heroSubtitle:
      "Lock in 12x or 24x pure-water cleaning visits per year with zero follow-ups, guaranteed calendar slots, and maximum savings.",
    heroVideoUrl: "/videos/solar-cleaning.mp4",
    warrantyText: "Price-Locked 12 Months • Priority Monsoon & Summer Recoveries",
    icon: "ShieldCheck",
    iconColor: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/20",
    features: JSON.stringify([
      "Auto-Scheduled Monthly Clean Dates",
      "Up to 35% Savings vs One-Time Visits",
      "Full Annual Cleanliness History Portal",
    ]),
    proceduresJson: JSON.stringify([
      "Initial plant capacity audit & recurring monthly calendar lock",
      "Automated WhatsApp reminder 24 hours before each scheduled visit",
      "Routine < 30 PPM RO+DI deep pure-water wash every cycle",
      "Post-dust storm / bird-season extra priority slot access",
      "Year-round digital proof gallery stored in My Bookings",
    ]),
    benefitsJson: JSON.stringify([
      "Keeps solar panels operating near 98% optical peak every month",
      "Saves up to 35% per wash compared to single ad-hoc bookings",
      "Zero headache remembering when panels were last washed",
      "Resale & OEM warranty documentation maintained cleanly",
    ]),
    sectionsJson: JSON.stringify([
      {
        title: "Zero-Follow-Up Autopilot Calendar",
        subtitle: "Fixed Monthly Dates All Year Long",
        description:
          "Pick your preferred day of the month once. Our dispatch system automatically schedules your crew and uploads fresh before/after proof every cycle.",
        imageUrl:
          "https://res.cloudinary.com/dagsmbnaa/image/upload/v1796572526/solarshinex/services/solar-amc-cover.jpg",
        videoUrl: "/videos/solar-cleaning.mp4",
        points: ["12 Monthly Visits", "Free Rescheduling", "WhatsApp Alerts"],
        specs: [
          { label: "Cost Savings", value: "Up to 35% Off" },
          { label: "Booking Priority", value: "VIP Guaranteed" },
        ],
      },
      {
        title: "Full 12-Month Before/After Archive",
        subtitle: "Track Every Cleaning Visit Inside Your Portal",
        description:
          "View date-stamped cleanliness records and water TDS readings across all 12 visits directly from your customer dashboard.",
        imageUrl: "/images/hero/04-solar-amc.jpg",
        points: ["TDS Verified Every Time", "Monsoon Ready", "Transferable Contract"],
        specs: [
          { label: "Average Annual Gain", value: "+24% More Units" },
          { label: "Contract Flexibility", value: "Residential & C&I" },
        ],
      },
    ]),
    packagesJson: JSON.stringify([
      {
        title: "Quarterly Silver AMC (4 Visits/Yr)",
        price: "₹2,499",
        duration: "1 - 5 kW Yearly",
        recommended: false,
        features: [
          "4x Pure RO+DI Deep Washes",
          "Fixed Quarterly Dates",
          "Digital Proof Archive",
        ],
      },
      {
        title: "Monthly Gold AMC (12 Visits/Yr)",
        price: "₹5,999",
        duration: "Best Value Annual Care",
        recommended: true,
        features: [
          "12x Monthly < 30 PPM Panel Washes",
          "Priority Post-Storm Slot Access",
          "Zero Price Hike for 12 Months",
        ],
      },
      {
        title: "Commercial Fortnightly (24 Visits/Yr)",
        price: "₹14,999",
        duration: "High-Dust Commercial Sites",
        recommended: false,
        features: [
          "24x Bi-Weekly Rapid Clean Cycles",
          "Dedicated Account Team",
          "GST Tax Invoice Included",
        ],
      },
    ]),
    faqsJson: JSON.stringify([
      {
        question: "What happens if rain falls around my monthly scheduled AMC date?",
        answer:
          "You can reschedule any visit free of charge via WhatsApp or your My Bookings portal so you never waste a cleaning cycle.",
      },
      {
        question: "Does Solar AMC work for both homes and commercial factories?",
        answer:
          "Yes, we customize annual AMC cycles for 3 kW villas all the way up to 2 MW commercial and industrial facilities.",
      },
    ]),
    price: 499,
    isActive: true,
    order: 7,
  },
];
