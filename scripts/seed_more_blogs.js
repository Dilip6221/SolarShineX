const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const posts = [
    {
      slug: "why-professional-solar-panel-cleaning-matters",
      title: "Why Professional Solar Panel Cleaning Matters: Maximize Energy, Protect Your Investment",
      category: "Solar Economics & Loss",
      seoTitle: "Why Professional Solar Panel Cleaning Matters | SolarShineX",
      seoDescription:
        "Solar energy is one of the smartest investments. Learn why professional pure water cleaning maximizes annual energy production.",
      tags: "solar cleaning, energy yield, commercial solar, pure water",
      thumbnailUrl: "/images/hero/02-soiling-losses.jpg",
      summary:
        "Solar energy is one of the smartest investments for homes, businesses, factories, and large-scale industries. However, uncleaned airborne dust can reduce overall plant yield by over 30% annually.",
      readTime: "5 min read",
      authorName: "SolarShineX Studio",
      authorRole: "Chief Plant Operations Lead",
      views: 420,
      likes: 31,
      status: "PUBLISHED",
      content:
        "<h2>Maximize Energy Output with Professional Cleaning</h2><p>Solar energy is one of the smartest investments for homes, businesses, and commercial facilities. Without regular demineralized pure water washing, particulate matter and environmental pollutants decrease photovoltaic output by up to 30% annually.</p><h3>Key Operational Advantages</h3><ul><li>Zero abrasion rotary sweeps protect anti-reflective nano coatings.</li><li>TDS below 30 PPM guarantees zero water-spot calcification.</li><li>Eliminates thermal hotspot risks before permanent cell degradation occurs.</li></ul>",
    },
    {
      slug: "solar-panel-hard-water-stain-removal-ahmedabad",
      title: "Solar Panel Hard Water Stain Removal Ahmedabad",
      category: "Maintenance Guide",
      seoTitle: "Solar Panel Hard Water Stain Removal Ahmedabad | SolarShineX",
      seoDescription:
        "Solar panel hard water stain removal in Ahmedabad — fix white calcification from borewell water and restore optical glass clarity.",
      tags: "hard water removal, Ahmedabad solar, borewell stains, calcification fix",
      thumbnailUrl: "/images/hero/01-soft-water.jpg",
      summary:
        "Solar panel hard water stain removal in Ahmedabad — fix white calcification from borewell water and restore optical glass clarity with specialized demineralized chemistry.",
      readTime: "4 min read",
      authorName: "SolarShineX Studio",
      authorRole: "Chief Chemistry & Coatings Lead",
      views: 312,
      likes: 27,
      status: "PUBLISHED",
      content:
        "<h2>Eliminate Stubborn Borewell Mineral Scaling</h2><p>Borewell water across Ahmedabad and Gujarat deposits dense calcium and magnesium salts on solar modules. Our specialized de-scaling chemistry restores 100% optical clarity without scratching manufacturer silica coatings.</p>",
    },
    {
      slug: "solar-panel-bird-dropping-cleaning-ahmedabad",
      title: "Solar Panel Bird Dropping Cleaning Ahmedabad",
      category: "Thermal Inspection",
      seoTitle: "Solar Panel Bird Dropping Cleaning Ahmedabad | SolarShineX",
      seoDescription:
        "Solar panel bird dropping cleaning in Ahmedabad — remove pigeon mess safely, prevent hotspots, restore output.",
      tags: "bird dropping cleaning, pigeon droppings, Ahmedabad solar maintenance, hotspot defense",
      thumbnailUrl: "/images/hero/03-drone-thermal.jpg",
      summary:
        "Solar panel bird dropping cleaning in Ahmedabad — remove pigeon mess safely, prevent hotspots, restore output with certified bio-enzyme non-abrasive wash.",
      readTime: "3 min read",
      authorName: "SolarShineX Studio",
      authorRole: "Solar Asset Performance Engineer",
      views: 295,
      likes: 19,
      status: "PUBLISHED",
      content:
        "<h2>Protect Solar Arrays from Dangerous Pigeon Droppings</h2><p>Localized bird droppings act as opaque shading masks that force cells into reverse bias heating, reaching temperatures up to 85°C. Safe, non-corrosive enzyme washing eliminates droppings without compromising the module warranty.</p>",
    },
  ];

  for (const p of posts) {
    const existing = await prisma.blogPost.findUnique({
      where: { slug: p.slug },
    });
    if (!existing) {
      await prisma.blogPost.create({ data: p });
      console.log("Created blog:", p.slug);
    } else {
      console.log("Already exists:", p.slug);
    }
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
