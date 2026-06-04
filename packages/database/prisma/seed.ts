import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // Clean existing data
  await prisma.report.deleteMany();
  await prisma.auditItem.deleteMany();
  await prisma.audit.deleteMany();
  await prisma.chatMessage.deleteMany();
  await prisma.chatSession.deleteMany();
  await prisma.documentChunk.deleteMany();
  await prisma.document.deleteMany();
  await prisma.organizationMember.deleteMany();
  await prisma.organization.deleteMany();
  await prisma.user.deleteMany();

  console.log('Cleaned existing data');

  // Create users
  const hashedPassword = await bcrypt.hash('password123', 10);

  const user1 = await prisma.user.create({
    data: {
      name: 'John Doe',
      email: 'john@example.com',
      password: hashedPassword,
    },
  });

  const user2 = await prisma.user.create({
    data: {
      name: 'Jane Smith',
      email: 'jane@example.com',
      password: hashedPassword,
    },
  });

  console.log('Created users');

  // Create organizations
  const org1 = await prisma.organization.create({
    data: {
      name: 'Acme Corporation',
      slug: 'acme-corp-abc123',
    },
  });

  const org2 = await prisma.organization.create({
    data: {
      name: 'Tech Startup',
      slug: 'tech-startup-xyz789',
    },
  });

  console.log('Created organizations');

  // Add members to organizations
  await prisma.organizationMember.createMany({
    data: [
      {
        organizationId: org1.id,
        userId: user1.id,
        role: 'OWNER',
      },
      {
        organizationId: org1.id,
        userId: user2.id,
        role: 'MEMBER',
      },
      {
        organizationId: org2.id,
        userId: user2.id,
        role: 'OWNER',
      },
    ],
  });

  console.log('Added organization members');

  // Create documents
  const doc1 = await prisma.document.create({
    data: {
      organizationId: org1.id,
      uploadedById: user1.id,
      title: 'Quality Management SOP',
      fileName: 'quality-sop.pdf',
      fileType: 'application/pdf',
      fileSize: 245760,
      storageKey: `${org1.id}/doc1-quality-sop.pdf`,
      status: 'READY',
    },
  });

  const doc2 = await prisma.document.create({
    data: {
      organizationId: org1.id,
      uploadedById: user1.id,
      title: 'Safety Procedures Manual',
      fileName: 'safety-manual.pdf',
      fileType: 'application/pdf',
      fileSize: 184320,
      storageKey: `${org1.id}/doc2-safety-manual.pdf`,
      status: 'READY',
    },
  });

  const doc3 = await prisma.document.create({
    data: {
      organizationId: org1.id,
      uploadedById: user2.id,
      title: 'Environmental Policy',
      fileName: 'env-policy.docx',
      fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      fileSize: 102400,
      storageKey: `${org1.id}/doc3-env-policy.docx`,
      status: 'READY',
    },
  });

  const doc4 = await prisma.document.create({
    data: {
      organizationId: org1.id,
      uploadedById: user1.id,
      title: 'HR Handbook',
      fileName: 'hr-handbook.pdf',
      fileType: 'application/pdf',
      fileSize: 307200,
      storageKey: `${org1.id}/doc4-hr-handbook.pdf`,
      status: 'UPLOADED',
    },
  });

  console.log('Created documents');

  // Create document chunks (simulating processed documents)
  const chunks = [
    {
      organizationId: org1.id,
      documentId: doc1.id,
      content: '1. Purpose: This Standard Operating Procedure (SOP) establishes the quality management framework for all manufacturing processes at Acme Corporation. It defines the requirements for quality control, quality assurance, and continuous improvement.',
      pageNumber: 1,
      chunkIndex: 0,
      tokenCount: 45,
    },
    {
      organizationId: org1.id,
      documentId: doc1.id,
      content: '2. Scope: This SOP applies to all departments involved in manufacturing, including production, quality control, warehouse, and shipping. All employees must comply with the procedures outlined in this document.',
      pageNumber: 1,
      chunkIndex: 1,
      tokenCount: 38,
    },
    {
      organizationId: org1.id,
      documentId: doc1.id,
      content: '3. Quality Control Procedures: 3.1 Incoming Material Inspection - All raw materials must be inspected upon receipt. Check for damage, verify quantities against purchase orders, and test samples according to the material specification sheet.',
      pageNumber: 2,
      chunkIndex: 2,
      tokenCount: 42,
    },
    {
      organizationId: org1.id,
      documentId: doc1.id,
      content: '3.2 In-Process Quality Checks - Quality inspectors must perform checks at the following stages: (a) After initial processing, (b) Before assembly, (c) After assembly, (d) Before packaging. Each check must be documented in the Quality Control Log.',
      pageNumber: 2,
      chunkIndex: 3,
      tokenCount: 48,
    },
    {
      organizationId: org1.id,
      documentId: doc1.id,
      content: '3.3 Final Product Testing - Every finished product must undergo final testing before release. Testing includes: visual inspection, functional testing, safety compliance check, and packaging integrity verification.',
      pageNumber: 3,
      chunkIndex: 4,
      tokenCount: 35,
    },
    {
      organizationId: org1.id,
      documentId: doc1.id,
      content: '4. Document Control: All quality documents must be controlled. Changes require approval from the Quality Manager. Obsolete documents must be archived and marked as superseded. The document control register must be maintained.',
      pageNumber: 4,
      chunkIndex: 5,
      tokenCount: 36,
    },
    {
      organizationId: org1.id,
      documentId: doc1.id,
      content: '5. Corrective and Preventive Actions (CAPA): When non-conformances are identified, a CAPA report must be initiated. The report must include: root cause analysis, corrective actions, preventive measures, and effectiveness verification.',
      pageNumber: 5,
      chunkIndex: 6,
      tokenCount: 38,
    },
    {
      organizationId: org1.id,
      documentId: doc2.id,
      content: '1. Safety Policy Statement: Acme Corporation is committed to providing a safe and healthy workplace for all employees, contractors, and visitors. Safety is our top priority and everyone is responsible for maintaining a safe work environment.',
      pageNumber: 1,
      chunkIndex: 0,
      tokenCount: 40,
    },
    {
      organizationId: org1.id,
      documentId: doc2.id,
      content: '2. Personal Protective Equipment (PPE): All employees must wear appropriate PPE in designated areas. Required PPE includes: safety glasses, hard hats, steel-toed boots, and high-visibility vests. PPE must be inspected before each use.',
      pageNumber: 1,
      chunkIndex: 1,
      tokenCount: 42,
    },
    {
      organizationId: org1.id,
      documentId: doc2.id,
      content: '3. Emergency Procedures: In case of emergency, follow these steps: (1) Activate the alarm, (2) Evacuate via nearest exit, (3) Assemble at designated meeting point, (4) Report to your supervisor, (5) Do not re-enter until authorized.',
      pageNumber: 2,
      chunkIndex: 2,
      tokenCount: 40,
    },
    {
      organizationId: org1.id,
      documentId: doc2.id,
      content: '4. Hazard Communication: All hazardous materials must be properly labeled with Safety Data Sheets (SDS) readily accessible. Employees must be trained on the hazards of chemicals they work with and proper handling procedures.',
      pageNumber: 3,
      chunkIndex: 3,
      tokenCount: 36,
    },
    {
      organizationId: org1.id,
      documentId: doc3.id,
      content: '1. Environmental Policy: Tech Startup is committed to minimizing our environmental impact. We strive to reduce waste, conserve energy, and comply with all environmental regulations.',
      pageNumber: 1,
      chunkIndex: 0,
      tokenCount: 30,
    },
    {
      organizationId: org1.id,
      documentId: doc3.id,
      content: '2. Waste Management: All waste must be segregated into recyclable and non-recyclable categories. Hazardous waste must be disposed of through authorized contractors. Waste reduction targets are reviewed annually.',
      pageNumber: 1,
      chunkIndex: 1,
      tokenCount: 35,
    },
  ];

  await prisma.documentChunk.createMany({
    data: chunks,
  });

  console.log('Created document chunks');

  // Create chat session
  const chatSession = await prisma.chatSession.create({
    data: {
      organizationId: org1.id,
      userId: user1.id,
      title: 'Quality SOP Questions',
    },
  });

  // Create chat messages
  await prisma.chatMessage.createMany({
    data: [
      {
        organizationId: org1.id,
        chatSessionId: chatSession.id,
        role: 'USER',
        content: 'What are the quality control procedures for incoming materials?',
      },
      {
        organizationId: org1.id,
        chatSessionId: chatSession.id,
        role: 'ASSISTANT',
        content: 'According to the Quality Management SOP, all raw materials must be inspected upon receipt. The inspection includes: checking for damage, verifying quantities against purchase orders, and testing samples according to the material specification sheet.',
        citations: JSON.stringify([
          {
            documentId: doc1.id,
            documentTitle: 'Quality Management SOP',
            pageNumber: 2,
            chunkId: 'chunk-2',
          },
        ]),
      },
    ],
  });

  console.log('Created chat session and messages');

  // Create audit
  const audit = await prisma.audit.create({
    data: {
      organizationId: org1.id,
      createdById: user1.id,
      title: 'ISO 9001 Internal Audit',
      description: 'Annual quality management system audit',
      framework: 'ISO_9001',
      status: 'COMPLETED',
    },
  });

  // Create audit items
  await prisma.auditItem.createMany({
    data: [
      {
        organizationId: org1.id,
        auditId: audit.id,
        title: 'Quality Policy Documented',
        description: 'Organization must have a documented quality policy',
        status: 'COMPLIANT',
        evidence: 'Quality Management SOP section 1 establishes the quality policy and framework for all manufacturing processes.',
        recommendation: null,
        citations: JSON.stringify([{ documentTitle: 'Quality Management SOP', pageNumber: 1 }]),
      },
      {
        organizationId: org1.id,
        auditId: audit.id,
        title: 'Document Control System',
        description: 'Must have a system to control quality documents',
        status: 'COMPLIANT',
        evidence: 'Section 4 of Quality Management SOP describes document control procedures including approval process and archiving.',
        recommendation: null,
        citations: JSON.stringify([{ documentTitle: 'Quality Management SOP', pageNumber: 4 }]),
      },
      {
        organizationId: org1.id,
        auditId: audit.id,
        title: 'Incoming Material Inspection',
        description: 'Raw materials must be inspected upon receipt',
        status: 'COMPLIANT',
        evidence: 'Section 3.1 defines incoming material inspection procedures including damage check, quantity verification, and sample testing.',
        recommendation: null,
        citations: JSON.stringify([{ documentTitle: 'Quality Management SOP', pageNumber: 2 }]),
      },
      {
        organizationId: org1.id,
        auditId: audit.id,
        title: 'In-Process Quality Checks',
        description: 'Quality checks must be performed at key stages',
        status: 'COMPLIANT',
        evidence: 'Section 3.2 defines four quality check stages: after initial processing, before assembly, after assembly, and before packaging.',
        recommendation: null,
        citations: JSON.stringify([{ documentTitle: 'Quality Management SOP', pageNumber: 2 }]),
      },
      {
        organizationId: org1.id,
        auditId: audit.id,
        title: 'CAPA System',
        description: 'Must have corrective and preventive action system',
        status: 'COMPLIANT',
        evidence: 'Section 5 establishes CAPA requirements including root cause analysis, corrective actions, and effectiveness verification.',
        recommendation: null,
        citations: JSON.stringify([{ documentTitle: 'Quality Management SOP', pageNumber: 5 }]),
      },
      {
        organizationId: org1.id,
        auditId: audit.id,
        title: 'Employee Training Records',
        description: 'Must maintain training records for all employees',
        status: 'MISSING',
        evidence: null,
        recommendation: 'Implement a training management system to track employee training records and certifications.',
        citations: JSON.stringify([]),
      },
      {
        organizationId: org1.id,
        auditId: audit.id,
        title: 'Supplier Evaluation',
        description: 'Must evaluate and monitor suppliers',
        status: 'PARTIAL',
        evidence: 'Incoming material inspection is documented, but formal supplier evaluation criteria are not defined.',
        recommendation: 'Develop a formal supplier evaluation procedure with criteria for assessment and monitoring.',
        citations: JSON.stringify([{ documentTitle: 'Quality Management SOP', pageNumber: 2 }]),
      },
      {
        organizationId: org1.id,
        auditId: audit.id,
        title: 'Management Review',
        description: 'Top management must review the quality system regularly',
        status: 'NEEDS_REVIEW',
        evidence: null,
        recommendation: 'Establish a management review schedule and document review meeting minutes.',
        citations: JSON.stringify([]),
      },
    ],
  });

  console.log('Created audit with items');

  // Create report
  const report = await prisma.report.create({
    data: {
      organizationId: org1.id,
      createdById: user1.id,
      auditId: audit.id,
      title: 'ISO 9001 Audit Report',
      status: 'COMPLETED',
      content: `# ISO 9001 Audit Report

## Executive Summary

This report presents the findings of the internal ISO 9001 audit conducted at Acme Corporation. The audit assessed the effectiveness of the quality management system against ISO 9001:2015 requirements.

## Compliance Overview

- **Total Items:** 8
- **Compliant:** 5 (62.5%)
- **Partial:** 1 (12.5%)
- **Missing:** 1 (12.5%)
- **Needs Review:** 1 (12.5%)

## Detailed Findings

### Compliant Areas

1. **Quality Policy** - Well documented in Quality Management SOP
2. **Document Control** - Proper procedures in place
3. **Incoming Material Inspection** - Clear procedures defined
4. **In-Process Quality Checks** - Four-stage inspection process
5. **CAPA System** - Comprehensive corrective action procedures

### Areas for Improvement

1. **Employee Training Records** (MISSING) - No training management system in place
2. **Supplier Evaluation** (PARTIAL) - Need formal evaluation criteria
3. **Management Review** (NEEDS REVIEW) - Schedule and documentation required

## Recommendations

1. Implement a digital training management system
2. Develop formal supplier evaluation procedure
3. Establish quarterly management review meetings

## Conclusion

The quality management system shows strong compliance in core areas. Addressing the identified gaps will strengthen the overall QMS and improve ISO 9001 certification readiness.`,
    },
  });

  console.log('Created report');

  console.log('\nSeed completed successfully!');
  console.log('\nTest Data Summary:');
  console.log('==================');
  console.log(`Users: john@example.com / jane@example.com (password: password123)`);
  console.log(`Organizations: Acme Corporation, Tech Startup`);
  console.log(`Documents: 4 (3 READY, 1 UPLOADED)`);
  console.log(`Document Chunks: ${chunks.length}`);
  console.log(`Chat Sessions: 1`);
  console.log(`Audits: 1 (ISO_9001, COMPLETED)`);
  console.log(`Reports: 1 (COMPLETED)`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
