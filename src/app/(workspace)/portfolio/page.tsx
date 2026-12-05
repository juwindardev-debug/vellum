import type { Metadata } from "next";
import { PageHeading } from "@/components/ui/page-heading";
import { Badge } from "@/components/ui/badge";
import { AssetRegister } from "@/components/portfolio/asset-register";
import { getWorkspaceDataset } from "@/lib/data/repository";

export const metadata: Metadata = { title: "Portfolio · Asset Register" };

export default async function PortfolioPage() {
  const dataset = await getWorkspaceDataset();

  return (
    <div>
      <PageHeading
        eyebrow="Portfolio / Register"
        title="Asset register"
        description="A governed inventory of reported assets, their owning entities, valuation provenance and verification status. All figures are illustrative demonstration data."
        actions={<Badge variant="outline">{dataset.assets.length} assets</Badge>}
      />
      <AssetRegister
        assets={dataset.assets}
        entities={dataset.entities.map((e) => ({ id: e.id, name: e.name }))}
      />
    </div>
  );
}
