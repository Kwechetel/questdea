import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🔄 Starting data restoration...\n");

  // 1. Restore Hillary Joia as Team Member
  console.log("👤 Restoring Hillary Joia...");
  try {
    // Check if Hillary Joia already exists
    const existing = await prisma.teamMember.findFirst({
      where: { name: "Hillary Joia" },
    });

    if (existing) {
      // Update existing
      const hillary = await prisma.teamMember.update({
        where: { id: existing.id },
        data: {
          name: "Hillary Joia",
          role: "Junior Dev and System Support Technician",
          description:
            "Hillary Joia is our passionate Junior Developer and System Support Technician, bringing dedication and technical expertise to the LASTTE team. She plays a crucial role in development and system maintenance, ensuring our projects run smoothly and efficiently.",
          image: null, // Add image URL if available
          facebookUrl: null, // Add if available
          linkedinUrl: null, // Add if available
          order: 1,
        },
      });
      console.log("✅ Hillary Joia updated:", hillary.name);
    } else {
      // Create new
      const hillary = await prisma.teamMember.create({
        data: {
          name: "Hillary Joia",
          role: "Junior Dev and System Support Technician",
          description:
            "Hillary Joia is our passionate Junior Developer and System Support Technician, bringing dedication and technical expertise to the LASTTE team. She plays a crucial role in development and system maintenance, ensuring our projects run smoothly and efficiently.",
          image: null, // Add image URL if available
          facebookUrl: null, // Add if available
          linkedinUrl: null, // Add if available
          order: 1,
        },
      });
      console.log("✅ Hillary Joia created:", hillary.name);
    }
  } catch (error: any) {
    console.error("❌ Error restoring Hillary Joia:", error.message);
  }

  // 2. Restore All 6 Insights
  console.log("\n📚 Restoring Insights...");
  const insights = [
    {
      title: "Building Scalable Microservices Architecture",
      slug: "building-scalable-microservices-architecture",
      description:
        "A deep dive into designing microservices that scale from startup to enterprise. Learn the patterns, pitfalls, and best practices we've discovered building production systems.",
      category: "Architecture",
      readTime: "12 min",
      author: "LASTTE Team",
      tags: ["Microservices", "Scalability", "System Design"],
      featured: true,
      published: true,
    },
    {
      title: "From MVP to Production: A Real-World Case Study",
      slug: "from-mvp-to-production-real-world-case-study",
      description:
        "How we helped a fintech startup scale from 0 to 100K users in 6 months. The technical decisions, trade-offs, and lessons learned along the way.",
      category: "Case Study",
      readTime: "15 min",
      author: "LASTTE Team",
      tags: ["Fintech", "Scaling", "Production"],
      featured: true,
      published: true,
    },
    {
      title: "Database Design Patterns for High-Traffic Applications",
      slug: "database-design-patterns-high-traffic-applications",
      description:
        "Exploring database architectures that handle millions of requests. When to use SQL vs NoSQL, sharding strategies, and caching layers.",
      category: "Engineering",
      readTime: "10 min",
      author: "LASTTE Team",
      tags: ["Database", "Performance", "Architecture"],
      featured: false,
      published: true,
    },
    {
      title: "Security First: Building Trust in Digital Products",
      slug: "security-first-building-trust-digital-products",
      description:
        "Security isn't an afterthought—it's a foundation. How we implement security at every layer, from authentication to data encryption.",
      category: "Security",
      readTime: "8 min",
      author: "LASTTE Team",
      tags: ["Security", "Best Practices", "Compliance"],
      featured: false,
      published: true,
    },
    {
      title: "Product Strategy: Aligning Technology with Business Goals",
      slug: "product-strategy-aligning-technology-business-goals",
      description:
        "Technology decisions should serve business objectives. A framework for making technical choices that drive real value.",
      category: "Strategy",
      readTime: "11 min",
      author: "LASTTE Team",
      tags: ["Strategy", "Product", "Business"],
      featured: false,
      published: true,
    },
    {
      title: "CI/CD Pipelines: From Concept to Deployment",
      slug: "ci-cd-pipelines-concept-to-deployment",
      description:
        "Building robust deployment pipelines that catch issues early and deploy with confidence. Tools, practices, and automation strategies.",
      category: "DevOps",
      readTime: "9 min",
      author: "LASTTE Team",
      tags: ["DevOps", "CI/CD", "Automation"],
      featured: false,
      published: true,
    },
  ];

  for (const insight of insights) {
    try {
      const created = await prisma.insight.upsert({
        where: { slug: insight.slug },
        update: insight,
        create: insight,
      });
      console.log(`✅ Insight restored: "${created.title}"`);
    } catch (error: any) {
      console.error(
        `❌ Error restoring insight "${insight.title}":`,
        error.message
      );
    }
  }

  // 3. Restore Case Studies
  console.log("\n📖 Restoring Case Studies...");
  const caseStudies = [
    {
      title: "LASTTE Digital Agency Platform",
      slug: "lastte-digital-agency-platform",
      summary:
        "A comprehensive digital agency platform that combines a public-facing website with a powerful content management system and lead tracking capabilities. The platform enables the agency to showcase their work, publish insights, manage case studies, and track leads—all through an intuitive admin dashboard.",
      stack: "Next.js, TypeScript, Material-UI, Prisma, PostgreSQL, NextAuth.js, Vercel",
      coverImageUrl: null,
      body: `# Case Study: LASTTE Digital Agency Platform

## Project Overview

**Client:** LASTTE Digital Agency  
**Project Type:** Full-Stack Web Application with CMS  
**Timeline:** MVP Development  
**Status:** ✅ Production Ready  
**Live URL:** [https://lastte.vercel.app](https://lastte.vercel.app)

---

## Executive Summary

LASTTE is a comprehensive digital agency platform that combines a public-facing website with a powerful content management system and lead tracking capabilities. The platform enables the agency to showcase their work, publish insights, manage case studies, and track leads—all through an intuitive admin dashboard.

---

## The Challenge

LASTTE needed a modern, scalable platform that would:

1. **Showcase Agency Services** - Present portfolio work, services, and company information professionally
2. **Content Management** - Enable non-technical team members to manage blog posts and case studies
3. **Lead Generation** - Capture and track potential client inquiries from contact forms
4. **Secure Admin Access** - Protect sensitive content management features with robust authentication
5. **Performance & Scalability** - Ensure fast load times and ability to handle growth
6. **Modern User Experience** - Provide an engaging, responsive design across all devices

---

## The Solution

We developed a full-stack Next.js application with a custom CMS, implementing:

### Architecture Decisions

- **Next.js 15 (Pages Router)** - Server-side rendering for optimal SEO and performance
- **TypeScript** - Type safety throughout the application
- **Material-UI** - Consistent, professional UI components
- **Prisma ORM** - Type-safe database access with PostgreSQL
- **NextAuth.js** - Secure authentication with role-based access control
- **Vercel Deployment** - Optimized hosting with edge functions

### Key Features Implemented

#### 1. Public Website

- **Home Page** - Hero section, services showcase, call-to-action sections
- **About Page** - Company mission, values, and dynamic team section with member profiles
- **Work/Portfolio** - Showcase of case studies with filtering and detailed views
- **Insights/Blog** - Article listings with categories, search, and full article pages
- **Contact** - Lead capture form with WhatsApp integration

#### 2. Admin Dashboard

- **Content Management**
  - Team member management (CRUD operations with image uploads)
  - Case study editor with markdown support
  - Insights/blog post management
  - Lead tracking and status management

- **Authentication & Security**
  - Role-based access control (Admin/Client)
  - Secure session management
  - Protected API routes

#### 3. Technical Implementation

- **Database Schema** - Well-structured Prisma models for all entities
- **API Routes** - RESTful endpoints for all CRUD operations
- **Image Handling** - Vercel Blob storage for team member images
- **Form Validation** - Zod schema validation for all inputs
- **Error Handling** - Comprehensive error handling and user feedback

---

## Technologies Used

- **Frontend:** Next.js 15, React, TypeScript, Material-UI, Framer Motion
- **Backend:** Next.js API Routes, Prisma ORM
- **Database:** PostgreSQL (Neon)
- **Authentication:** NextAuth.js
- **Storage:** Vercel Blob
- **Deployment:** Vercel
- **Other:** Zod (validation), React Markdown, bcrypt

---

## Results

✅ **Fully Functional Platform** - Complete CMS and public website  
✅ **Secure Admin Access** - Role-based authentication system  
✅ **Content Management** - Easy-to-use admin interface for all content  
✅ **Lead Tracking** - Comprehensive lead management system  
✅ **Performance** - Fast load times with Next.js SSR  
✅ **Scalable Architecture** - Ready for future growth  
✅ **Production Ready** - Deployed and live at lastte.vercel.app

---

## Key Achievements

1. **Rapid Development** - MVP completed with all core features
2. **Type Safety** - Full TypeScript implementation reduces bugs
3. **User Experience** - Intuitive admin interface and engaging public site
4. **Scalability** - Architecture supports future feature additions
5. **Security** - Robust authentication and authorization system

---

## Lessons Learned

- Next.js Pages Router provides excellent SSR capabilities for content sites
- Prisma ORM significantly speeds up database operations
- Material-UI offers consistent design with minimal custom CSS
- Vercel deployment is seamless for Next.js applications
- TypeScript catches errors early in development

---

## Future Enhancements

- Client portal for project tracking
- Advanced analytics and reporting
- Email notifications for new leads
- Multi-language support
- Advanced search functionality
- Integration with more third-party services

---

## Conclusion

The LASTTE Digital Agency Platform successfully delivers a modern, scalable solution that meets all the agency's requirements. The platform provides an excellent foundation for future growth and feature additions, with a clean architecture that makes maintenance and updates straightforward.`,
      published: true,
    },
  ];

  for (const caseStudy of caseStudies) {
    try {
      const created = await prisma.caseStudy.upsert({
        where: { slug: caseStudy.slug },
        update: caseStudy,
        create: caseStudy,
      });
      console.log(`✅ Case Study restored: "${created.title}"`);
    } catch (error: any) {
      console.error(
        `❌ Error restoring case study "${caseStudy.title}":`,
        error.message
      );
    }
  }

  console.log("\n✨ Data restoration completed!");
  console.log("\n📝 Note: Please update the following with actual data:");
  console.log("   - Hillary Joia's role, description, and social links");
  console.log("   - Case study titles, content, and details");
}

main()
  .catch((e) => {
    console.error("❌ Restoration failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

