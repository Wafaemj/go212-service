import Layout from "@/components/Layout";
import { SEO } from "@/components/SEO";

const MentionsLegalesPage = () => (
  <Layout>
    <SEO title="Mentions Légales | Go 212" description="Mentions légales du site Go 212 – informations juridiques, éditeur, hébergeur." />
    <div className="pt-28 pb-16 container mx-auto px-4 max-w-3xl">
      <h1 className="font-display text-3xl md:text-4xl font-bold mb-8">Mentions Légales</h1>

      <div className="space-y-8 text-muted-foreground leading-relaxed">
        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Éditeur du site</h2>
          <p>Le site <strong className="text-foreground">go212.ma</strong> est édité par :</p>
          <ul className="list-disc pl-6 mt-2 space-y-1">
            <li><strong className="text-foreground">Raison sociale :</strong> Go 212</li>
            <li><strong className="text-foreground">Siège social :</strong> Casablanca, Maroc</li>
            <li><strong className="text-foreground">Téléphone :</strong> +212 6 60 88 01 10</li>
            <li><strong className="text-foreground">Email :</strong> contact@go212.ma</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Hébergement</h2>
          <p>Le site est hébergé par Vercel Inc., 340 S Lemon Ave #4133, Walnut, CA 91789, États-Unis.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Propriété intellectuelle</h2>
          <p>
            L'ensemble du contenu de ce site (textes, images, logos, vidéos, graphismes) est protégé par le droit d'auteur.
            Toute reproduction, représentation ou diffusion, en tout ou partie, du contenu de ce site sans autorisation préalable est strictement interdite.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Responsabilité</h2>
          <p>
            Go 212 s'efforce de fournir des informations aussi précises que possible. Toutefois, Go 212 ne pourra être tenu responsable des omissions, inexactitudes ou carences dans la mise à jour de ces informations.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold text-foreground mb-3">Données personnelles</h2>
          <p>
            Conformément à la loi n° 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel, vous disposez d'un droit d'accès, de rectification et de suppression de vos données personnelles. Pour exercer ce droit, veuillez nous contacter à <strong className="text-foreground">contact@go212.ma</strong>.
          </p>
        </section>
      </div>
    </div>
  </Layout>
);

export default MentionsLegalesPage;
