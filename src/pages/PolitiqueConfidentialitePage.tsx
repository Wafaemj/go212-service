import Layout from "@/components/Layout";
import { SEO } from "@/components/SEO";

const PolitiqueConfidentialitePage = () => (
  <Layout>
    <SEO title="Politique de Confidentialité | Go 212" description="Politique de confidentialité de Go 212 – collecte, utilisation et protection de vos données personnelles." />
    <div className="pt-28 pb-16 container mx-auto px-4 max-w-3xl">
      <h1 className="font-display text-3xl md:text-4xl font-bold mb-8">Politique de Confidentialité</h1>

      <div className="space-y-8 text-muted-foreground leading-relaxed">
        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Introduction</h2>
          <p>
            Go 212 s'engage à protéger la vie privée de ses utilisateurs. Cette politique de confidentialité décrit les informations que nous collectons, comment nous les utilisons et les mesures que nous prenons pour les protéger.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Données collectées</h2>
          <p>Nous pouvons collecter les informations suivantes :</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>Nom et prénom</li>
            <li>Numéro de téléphone</li>
            <li>Adresse email</li>
            <li>Adresse postale (pour les services à domicile)</li>
            <li>Données de navigation (cookies, adresse IP)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Utilisation des données</h2>
          <p>Vos données sont utilisées pour :</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>Traiter vos demandes de services (GoRide, GoWash, GoClean, GoFix, GoPrint)</li>
            <li>Vous contacter dans le cadre de votre commande</li>
            <li>Améliorer nos services et votre expérience utilisateur</li>
            <li>Vous envoyer des communications commerciales (avec votre consentement)</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Conservation des données</h2>
          <p>
            Vos données personnelles sont conservées pendant la durée nécessaire à l'exécution du service demandé, et au maximum pendant 3 ans après votre dernier contact avec Go 212.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Partage des données</h2>
          <p>
            Vos données ne sont pas vendues ni cédées à des tiers. Elles peuvent être partagées avec nos prestataires de services dans le cadre strict de l'exécution de nos prestations.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Cookies</h2>
          <p>
            Notre site utilise des cookies pour améliorer votre expérience de navigation. Vous pouvez paramétrer votre navigateur pour refuser les cookies, mais certaines fonctionnalités du site pourraient ne plus être disponibles.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Vos droits</h2>
          <p>
            Conformément à la loi marocaine n° 09-08, vous disposez des droits suivants concernant vos données personnelles :
          </p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li>Droit d'accès</li>
            <li>Droit de rectification</li>
            <li>Droit de suppression</li>
            <li>Droit d'opposition</li>
          </ul>
          <p className="mt-2">
            Pour exercer ces droits, contactez-nous à <strong className="text-foreground">contact@go212.ma</strong> ou au <strong className="text-foreground">+212 6 60 88 01 10</strong>.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Modification de la politique</h2>
          <p>
            Go 212 se réserve le droit de modifier cette politique de confidentialité à tout moment. Les modifications prendront effet dès leur publication sur le site.
          </p>
          <p className="mt-2 text-sm">Dernière mise à jour : Mars 2026</p>
        </section>
      </div>
    </div>
  </Layout>
);

export default PolitiqueConfidentialitePage;
