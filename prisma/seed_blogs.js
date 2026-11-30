const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const count = await prisma.blogPost.count();
  if (count > 0) {
    console.log("Blog posts already seeded. Count:", count);
    return;
  }

  const posts = [
    {
      slug: "how-1mm-of-dust-wipes-out-25-percent-solar-generation",
      title: "How 1mm of Dust Wipes Out 25% of Monthly Solar Generation in India",
      category: "Solar Economics & Loss",
      seoTitle: "How 1mm Dust Causes 25% Solar Power Loss | SolarShineX India",
      seoDescription:
        "Mathematical breakdown of solar panel dust soiling losses across Gujarat, Rajasthan and NCR, and why automated pure-water washing pays for itself.",
      tags: "soiling loss, solar ROI, Gujarat solar, industrial dust, pure water cleaning",
      thumbnailUrl: "/images/hero/06-solarshinex.jpg",
      summary:
        "Dust storms, industrial soot, and vehicle exhaust settle into an opaque cake on solar glass. Here is the mathematical breakdown of power loss and why quarterly cleaning pays for itself in 10 days.",
      readTime: "4 min read",
      authorName: "SolarShineX Studio",
      authorRole: "Solar Asset Performance Engineer",
      views: 342,
      likes: 24,
      status: "PUBLISHED",
      content: `<h2>The Invisible Silent Power Killer on Indian Solar Roofs</h2>
<p>India is blessed with over 300 sunny days per year. However, high airborne particulate matter (PM2.5 and PM10), rapid highway expansion, and agricultural dust create an aggressive layer of grime across solar arrays within days.</p>

<h3>1. The Physics of Soiling Transmittance Loss</h3>
<p>Solar photovoltaic modules convert photons into electrons using high-purity silicon wafers. When dust particles settle on the protective tempered glass surface, they create three compounding negative effects:</p>
<ul>
  <li><strong>Direct Optical Shading:</strong> Inorganic quartz particles scatter incoming irradiance away from the photovoltaic junction.</li>
  <li><strong>Angle of Incidence Degradation:</strong> During morning and late afternoon hours, oblique sunlight reflects off angled soot layers rather than refracting into the cells.</li>
  <li><strong>Thermal Heat Trapping:</strong> A baked layer of black carbon dust absorbs ambient heat without generating electricity, raising panel surface temperature above 65°C and decreasing module voltage coefficient by 0.4% per degree Celsius.</li>
</ul>

<h3>2. The Financial Equation: 100 kW Plant Case Study</h3>
<p>Consider a typical commercial rooftop plant in Ahmedabad or Gurgaon generating 420 kWh daily at ₹8.50 per commercial unit:</p>
<ul>
  <li><strong>Clean Baseline Daily Revenue:</strong> 420 units × ₹8.50 = <strong>₹3,570/day</strong></li>
  <li><strong>Dirty Generation (25% Drop):</strong> 315 units × ₹8.50 = <strong>₹2,677/day</strong></li>
  <li><strong>Monthly Unrecovered Loss:</strong> ₹893/day × 30 days = <strong>₹26,790 lost every single month</strong></li>
</ul>

<blockquote>A bi-weekly dematerialized pure water wash costs less than 15% of your total lost generation. Clean panels do not cost money; dirty panels do.</blockquote>

<h3>3. Preventive Maintenance Protocol</h3>
<p>SolarShineX deploys calibrated zero-mineral soft water (TDS &lt; 30 PPM) and anti-scratch micro-fiber rotary sweeps that eliminate soiling cakes without scratching sensitive nanoscale anti-reflective coatings.</p>`,
    },
    {
      slug: "why-washing-panels-with-tap-water-voids-warranty",
      title: "Why Washing Panels with Borewell Tap Water Voids Your 25-Year Warranty",
      category: "Maintenance Guide",
      seoTitle: "Borewell Tap Water Damages Solar Panels | SolarShineX Guide",
      seoDescription:
        "Why high TDS hard water creates permanent calcium carbonate limestone scaling that permanently voids manufacturer solar warranty.",
      tags: "hard water damage, TDS scaling, pure water wash, warranty preservation, soft water",
      thumbnailUrl: "/images/hero/01-soft-water.jpg",
      summary:
        "Tap water contains calcium carbonate and magnesium salts. When water evaporates under 40°C heat, it creates permanent white crusts that act as optical mirrors, permanently blocking photons.",
      readTime: "5 min read",
      authorName: "SolarShineX Studio",
      authorRole: "Chief Chemistry & Coatings Lead",
      views: 518,
      likes: 38,
      status: "PUBLISHED",
      content: `<h2>Why Tap Water is the Worst Enemy of Hot Solar Glass</h2>
<p>Most plant owners believe that spraying solar panels with a standard garden hose or borewell water pump every Sunday is saving them money. In reality, it is causing irreversible structural damage to the module glass.</p>

<h3>1. The Chemistry of Calcium Carbonate Baking</h3>
<p>Borewell and municipal tap water across Western and Northern India commonly carries a Total Dissolved Solids (TDS) rating between <strong>450 PPM and 1,800 PPM</strong>. These minerals consist primarily of:</p>
<ul>
  <li>Calcium Carbonate (CaCO₃)</li>
  <li>Magnesium Sulfate (MgSO₄)</li>
  <li>Silica and iron oxides</li>
</ul>
<p>When this mineral-laden water strikes solar glass operating under 45°C ambient midday temperatures, the water evaporates in seconds. The dissolved minerals do not evaporate—they precipitate into crystalline limestone crusts chemically bonded to the glass.</p>

<h3>2. The Optical Mirror Phenomenon</h3>
<p>Unlike loose organic dust that can blow away in the wind, calcium scale forms an insoluble white film. Under solar irradiance, this white layer acts as a diffuse reflector, bouncing incoming photons straight back into the atmosphere.</p>

<h3>3. Micro-Abrasions and Voided Warranties</h3>
<p>When staff attempt to scrub these white chalk rings off using standard brooms, rags, or chemical detergents, they scratch the delicate anti-reflective (ARC) silica sol-gel coating. Major tier-1 manufacturers (including Waaree, Tata Power Solar, and Adani) specifically inspect microscopic coating scratches and deny 25-year performance warranties when hard water etching is detected.</p>

<p><strong>SolarShineX Standard:</strong> We bring containerized multi-stage reverse osmosis demineralized water with TDS guaranteed under 30 PPM, ensuring 100% spotless evaporation and zero mineral deposition.</p>`,
    },
    {
      slug: "thermal-hotspots-how-bird-droppings-melt-solar-cells",
      title: "Thermal Hotspots: How a Single Pigeon Dropping Can Melt a Solar Cell",
      category: "Thermal Inspection",
      seoTitle: "Thermal Hotspots & Bird Dropping Fire Hazards | SolarShineX AI",
      seoDescription:
        "Discover how localized shading causes reverse bias heating up to 85°C and how radiometric drone thermography isolates dead cells.",
      tags: "thermal drone, hotspot detection, bird droppings, fire safety, radiometric FLIR",
      thumbnailUrl: "/images/hero/03-drone-thermal.jpg",
      summary:
        "When bird droppings shade just one cell in a 72-cell panel, that cell stops generating electricity and turns into a power-consuming resistor, heating up to 85°C and creating fire risks.",
      readTime: "3 min read",
      authorName: "SolarShineX Studio",
      authorRole: "Aerial Thermography Specialist",
      views: 421,
      likes: 19,
      status: "PUBLISHED",
      content: `<h2>The Lethal Danger of Localized Shading</h2>
<p>Pigeons and birds love nesting beneath rooftop solar panels due to shade and shelter. While plant owners worry about visual dirt, bird droppings (guano) present a catastrophic electrical hazard that standard visual inspections miss entirely.</p>

<h3>1. How Reverse-Bias Converts Solar Cells into Heating Elements</h3>
<p>In a standard crystalline silicon solar panel, 60 or 72 cells are wired together in series strings. Every cell generates electrical current that flows along the string.</p>
<ul>
  <li>When a single cell is covered by an opaque bird dropping or fallen leaf, that cell can no longer generate current.</li>
  <li>However, the remaining 71 cells continue pushing high DC electrical current through the circuit.</li>
  <li>Because current must pass through the shaded cell, it is forced into <strong>reverse-bias breakdown</strong>.</li>
  <li>Instead of producing power, the shaded cell dissipates all current as pure thermal heat, functioning exactly like an electric stove heating element.</li>
</ul>

<h3>2. Temperatures Exceeding 85°C</h3>
<p>Under reverse bias, internal cell temperatures quickly surge past 85°C to 110°C. This causes:</p>
<ol>
  <li><strong>EVA Delamination:</strong> The protective polymer yellowing and melting away from the silicon wafer.</li>
  <li><strong>Solder Joint Fractures:</strong> Busbar solder melting and opening internal arcing circuits.</li>
  <li><strong>Glass Shatter &amp; Fire Hazard:</strong> Unequal thermal expansion cracking the tempered glass and exposing live DC voltage to rooftop rain.</li>
</ol>

<h3>3. Aerial FLIR Drone Thermography to the Rescue</h3>
<p>Human eyes cannot see reverse-bias heat. SolarShineX flies sub-degree radiometric thermal drones equipped with FLIR sensors that map every string in minutes, pin-pointing hotspot temperatures and triggering immediate technician dispatch before diode failure occurs.</p>`,
    },
  ];

  for (const post of posts) {
    await prisma.blogPost.create({ data: post });
  }

  console.log("Seeded 3 initial high-performance blog posts successfully.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
