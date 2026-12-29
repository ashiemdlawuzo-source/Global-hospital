import { LegalContactLink, LegalPageLayout, LegalSection } from '@/components/legal-page-layout';

export function PrivacyPolicy() {
  return (
    <LegalPageLayout title="Privacy Policy">
      <LegalSection title="1. Who we are">
        <p>
          Global Hospital Pi ("we", "us") provides access to medicines, medical kits, doctors and pharmacies in
          several countries, with payments made through the Pi Network. This Privacy Policy explains what
          information we collect, how we use it, and the choices you have.
        </p>
      </LegalSection>

      <LegalSection title="2. Information we collect">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>Email address</strong> when you contact us, register as a doctor or pharmacy, or ask us a
            question.
          </li>
          <li>
            <strong>Pi username and wallet details</strong> needed to identify you and confirm Pi payments. We do
            not receive your Pi password or private keys.
          </li>
          <li>
            <strong>Medical inquiries</strong> you type into the AI Doctor, messages to doctors or pharmacies, and
            symptoms or health details you choose to share.
          </li>
          <li>
            <strong>Payment records</strong> for purchases and consultations, such as amount, date, item or
            service, and transaction reference.
          </li>
          <li>
            <strong>Provider details</strong> submitted by doctors and pharmacies, such as name, phone number,
            city, address and photo.
          </li>
          <li>
            <strong>Technical data</strong> such as browser type, device type and the pages you visit, used to keep
            the site working and secure.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. How we use your information">
        <ul className="list-disc space-y-2 pl-6">
          <li>To process orders, Pi payments and consultation bookings.</li>
          <li>To connect you with doctors and pharmacies you choose to contact.</li>
          <li>To answer your questions and send important service updates.</li>
          <li>To review and approve doctor and pharmacy registrations.</li>
          <li>To keep the platform secure and prevent fraud or misuse.</li>
        </ul>
        <p>We do not sell your personal information.</p>
      </LegalSection>

      <LegalSection title="4. Medical information">
        <p>
          Information you share about your health is used only to respond to your request. The AI Doctor provides
          general information and is not a substitute for a licensed medical professional. Do not share more
          personal health information than you need, and never rely on the site for emergencies.
        </p>
      </LegalSection>

      <LegalSection title="5. Who we share information with">
        <p>We share information only where needed to run the service:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>The doctor or pharmacy you choose to contact or book with.</li>
          <li>The Pi Network, to process and verify payments.</li>
          <li>
            Trusted service providers that host our database, run our edge functions, or power the AI Doctor
            responses.
          </li>
          <li>Authorities, when required by law.</li>
        </ul>
      </LegalSection>

      <LegalSection title="6. How long we keep information">
        <p>
          We keep information only as long as needed for the purposes above, including meeting legal, accounting
          and dispute-resolution requirements. You can ask us to delete your information at any time, subject to
          those requirements.
        </p>
      </LegalSection>

      <LegalSection title="7. Security">
        <p>
          We use access controls and encryption in transit to protect your information. No online service can
          guarantee perfect security, so please avoid sharing passwords or private keys with anyone, including us.
        </p>
      </LegalSection>

      <LegalSection title="8. Children">
        <p>
          Our services are not directed to children under 13. If you believe a child has provided us with personal
          information, contact us and we will delete it.
        </p>
      </LegalSection>

      <LegalSection title="9. Your choices">
        <p>
          You may access, correct or delete your information, or withdraw consent for optional uses, by contacting
          us. We will respond within a reasonable time.
        </p>
      </LegalSection>

      <LegalSection title="10. Changes to this policy">
        <p>
          We may update this Privacy Policy from time to time. The "Last updated" date at the top shows when it
          last changed. Continued use of the site after an update means you accept the revised policy.
        </p>
      </LegalSection>

      <LegalSection title="11. Contact us">
        <p>
          For privacy questions or requests, email <LegalContactLink />.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
