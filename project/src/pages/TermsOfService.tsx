import { LegalContactLink, LegalPageLayout, LegalSection } from '@/components/legal-page-layout';

export function TermsOfService() {
  return (
    <LegalPageLayout title="Terms of Service">
      <LegalSection title="1. Acceptance of these terms">
        <p>
          By using Global Hospital Pi ("the Service"), you agree to these Terms of Service. If you do not agree,
          please do not use the Service.
        </p>
      </LegalSection>

      <LegalSection title="2. Medical disclaimer">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            The Service provides general health information and connects you with independent doctors and
            pharmacies. It does not diagnose, treat or prescribe.
          </li>
          <li>
            The AI Doctor is an automated assistant. Its replies may be incomplete or wrong and must not replace
            advice from a qualified medical professional.
          </li>
          <li>
            Do not use the Service for emergencies. In a medical emergency, call your local emergency number or go
            to the nearest hospital immediately.
          </li>
          <li>
            Doctors and pharmacies listed on the Service are responsible for their own care, products and
            licensing. We do not guarantee their services or outcomes.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Pi payments are final">
        <ul className="list-disc space-y-2 pl-6">
          <li>All payments made with Pi through the Service are final and non-refundable.</li>
          <li>
            Check the item, service, price and provider before you pay. Payments are processed on the Pi Network,
            which is outside our control.
          </li>
          <li>
            If a payment was taken but the order or booking was not recorded, contact us with the transaction
            details and we will investigate.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Your responsibilities">
        <ul className="list-disc space-y-2 pl-6">
          <li>Provide accurate information when you register, book or contact a provider.</li>
          <li>Keep your Pi account and devices secure.</li>
          <li>Use the Service only for lawful purposes and do not misuse, disrupt or attempt to access it improperly.</li>
          <li>Do not post false, abusive or misleading content, including fake doctor or pharmacy listings.</li>
          <li>Follow the instructions of your healthcare provider and the medicine guidance on each product.</li>
        </ul>
      </LegalSection>

      <LegalSection title="5. Providers and listings">
        <p>
          Doctors and pharmacies create their own listings. Listings are reviewed before they appear, but we do not
          control the quality, availability or legality of every product or service. Disputes about care should be
          raised directly with the provider, and we will help where we reasonably can.
        </p>
      </LegalSection>

      <LegalSection title="6. Intellectual property">
        <p>
          The Service, its design, text and branding belong to Global Hospital Pi or its licensors. You may use it
          for personal purposes but may not copy or resell it without permission.
        </p>
      </LegalSection>

      <LegalSection title="7. Limitation of liability">
        <p>
          To the fullest extent permitted by law, Global Hospital Pi is not liable for indirect or consequential
          losses, or for losses arising from medical decisions made using the Service, from provider conduct, or
          from interruptions to the Pi Network. Our total liability is limited to the amount you paid us in the
          three months before the claim.
        </p>
      </LegalSection>

      <LegalSection title="8. Suspension and termination">
        <p>
          We may suspend or close accounts, listings or access that break these terms or put users at risk.
        </p>
      </LegalSection>

      <LegalSection title="9. Changes to these terms">
        <p>
          We may update these terms. The "Last updated" date shows the latest version. Continued use of the Service
          after changes means you accept them.
        </p>
      </LegalSection>

      <LegalSection title="10. Contact us">
        <p>
          Questions about these terms can be sent to <LegalContactLink />.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
}
