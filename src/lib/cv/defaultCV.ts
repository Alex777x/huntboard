import { CVData } from "@/types/cv";

export const defaultCVData: CVData = {
  personal: {
    fullName: "Marek Kowalski",
    title: "Senior Java & Full-Stack Engineer",
    email: "marek.kowalski@example.com",
    phone: "+48 555 010 200",
    location: "Warsaw, Poland",
    summary:
      "Senior Software Engineer with over 5 years of experience designing, building, and scaling high-load distributed applications. Specialized in Java, Spring Boot, Hibernate, Apache Kafka, TypeScript, and PostgreSQL. Experienced with event-driven microservices, SQL query optimization, and containerized CI/CD delivery across European fintech and cloud teams.",
    linkedinUrl: "https://linkedin.com/in/marek-kowalski-demo",
  },
  skills: [
    "Java",
    "Spring Boot",
    "Hibernate",
    "Kafka",
    "SQL",
    "PL/SQL",
    "PostgreSQL",
    "Data JPA",
    "REST API",
    "Docker",
    "Microservices",
    "JDBC",
    "Maven",
    "DDD",
    "SOLID",
    "DRY",
    "CI/CD",
    "Git",
    "Clean Code",
    "Agile",
    "JUnit",
    "Mockito",
    "AssertJ",
    "TestContainers",
    "WireMock",
    "Checkstyle",
    "SonarQube",
    "Grafana",
    "Splunk",
    "OpenAPI (Swagger)",
    "Jira",
  ],
  experience: [
    {
      id: "exp-1",
      company: "NordicPay Systems",
      companyDescription:
        "A European financial technology engineering company building settlement, treasury, and compliance platforms.",
      role: "Senior Software Engineer",
      location: "Warsaw, Poland",
      startDate: "May 2025",
      endDate: "Present",
      current: true,
      description: "",
      projects: [
        {
          name: "Project LedgerCore: Multi-currency payment clearing & reporting platform.",
          highlights: [
            "Engineered high-throughput microservices for real-time financial settlement statements and regulatory exports.",
            "Led incremental migration of legacy PL/SQL stored procedures into modular Spring Boot services.",
            "Mentored database engineers transitioning to Java microservices through architecture reviews and pairing.",
          ],
        },
      ],
      technologies: ["Java", "Spring Boot", "Microservices", "PL/SQL", "Kafka"],
    },
    {
      id: "exp-2",
      company: "Vistula Cloud Labs",
      companyDescription:
        "A European cloud software consultancy delivering distributed event-streaming and data platforms.",
      role: "Java Software Engineer",
      location: "Krakow, Poland",
      startDate: "Sep 2022",
      endDate: "Dec 2024",
      current: false,
      description: "",
      projects: [
        {
          name: "Project CompareGrid: High-volume consumer comparison engine powered by 60+ microservices and Kafka Streams.",
          highlights: [
            "Built 15 streaming microservices for real-time pricing aggregation, replacing brittle batch pipelines.",
            "Standardized CI/CD pipelines across 60 services, cutting test and deployment cycle time by 50%.",
            "Maintained 97% automated unit and integration test coverage across core domain modules.",
            "Tuned complex PostgreSQL queries with composite indexes and keyset pagination, reducing p95 latency by 35%.",
          ],
        },
      ],
      technologies: ["Java", "Python", "Kafka", "Kafka Streams", "AWS", "GitLab CI/CD", "SQL"],
    },
    {
      id: "exp-3",
      company: "Baltic Data Works",
      companyDescription:
        "A regional software engineering house specializing in B2B workflow automation and enterprise portals.",
      role: "Software Developer",
      location: "Gdansk, Poland",
      startDate: "Sep 2019",
      endDate: "Aug 2022",
      current: false,
      description: "",
      projects: [
        {
          name: "Project InvoiceFlow (Jan 2021 - Aug 2022): Automated SMB invoicing and bank reconciliation suite.",
          highlights: [
            "Delivered a production MVP for multi-format financial statement exports (PDF, XLSX, CSV) within 8 weeks.",
            "Implemented a localized currency-to-words formatting library supporting PLN and EUR accounting rules.",
            "Cut batch PDF document rendering latency by 50% through streaming template generation.",
            "Coached QA engineers on automated API testing and Java test harness design.",
          ],
        },
        {
          name: "Project CampaignHub (Sep 2019 - Dec 2020): Multi-tenant customer messaging and analytics portal.",
          highlights: [
            "Decomposed a legacy monolith into independent domain services and standardized containerized local testing.",
            "Eliminated critical memory leaks and doubled SQL reporting throughput via query plan refactoring.",
          ],
        },
      ],
      technologies: ["Java", "Spring Boot", "Docker", "PostgreSQL", "TypeScript", "SQL"],
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "Warsaw University of Technology",
      degree: "B.Sc. in Computer Science",
    },
    {
      id: "edu-2",
      institution: "European Cloud Architecture Academy",
      degree: "Enterprise Distributed Systems Certificate",
    },
  ],
  projects: [],
  languages: [
    { language: "Polish", proficiency: "Native" },
    { language: "English", proficiency: "Advanced (C1)" },
    { language: "German", proficiency: "Intermediate (B1)" },
  ],
  gdprConsent: {
    enabled: true,
    text: "I hereby consent to my personal data being processed for the purpose of current and future recruitment processes.",
  },
};
