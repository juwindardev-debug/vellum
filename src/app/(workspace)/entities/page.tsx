import type { Metadata } from "next";
import { PageHeading } from "@/components/ui/page-heading";
import { SyntheticNotice } from "@/components/ui/synthetic-notice";
import { EntitiesWorkspace } from "@/components/entities/entities-workspace";
import type { EntityDetailData } from "@/components/entities/entity-detail-panel";
import { getWorkspaceDataset } from "@/lib/data/repository";
import {
  buildEntityRows,
  getAssetsForEntity,
  getDocumentsForEntity,
  getEntityTypeOptions,
  getJurisdictionOptions,
} from "@/lib/data/entities";
import {
  buildOwnershipGraph,
  buildOwnershipList,
  computeEffectiveOwnershipMap,
  getDirectOwners,
  getDirectSubsidiaries,
  RELATIONSHIP_LABEL,
} from "@/lib/data/ownership";

export const metadata: Metadata = { title: "Entities · Ownership" };

export default async function EntitiesPage() {
  const dataset = await getWorkspaceDataset();
  const rows = buildEntityRows(dataset);
  const graph = buildOwnershipGraph(dataset);
  const list = buildOwnershipList(dataset);
  const effectiveMap = computeEffectiveOwnershipMap(dataset);

  const details: Record<string, EntityDetailData> = {};
  for (const entity of dataset.entities) {
    details[entity.id] = {
      entity,
      effective:
        effectiveMap.get(entity.id) ?? {
          percent: 0,
          path: [],
          isDirect: false,
          ownedByPrincipal: false,
        },
      directOwners: getDirectOwners(dataset, entity.id).map(({ relationship, owner }) => ({
        id: relationship.id,
        ownerLabel: owner.label,
        ownerType: owner.type,
        directPercent: relationship.directPercent,
        relationshipLabel: RELATIONSHIP_LABEL[relationship.relationshipType],
        effectiveFrom: relationship.effectiveFrom,
        effectiveTo: relationship.effectiveTo,
        verification: relationship.verification,
      })),
      subsidiaries: getDirectSubsidiaries(dataset, entity.id).map(({ relationship, owned }) => ({
        id: relationship.id,
        name: owned?.name ?? relationship.ownedEntityId,
        directPercent: relationship.directPercent,
      })),
      assets: getAssetsForEntity(dataset, entity.id).map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        reportedValue: a.reportedValue,
        currency: a.currency,
      })),
      documents: getDocumentsForEntity(dataset, entity.id).map((d) => ({
        id: d.id,
        title: d.title,
        type: d.type,
        status: d.status,
      })),
      history: dataset.entityHistory.filter((h) => h.entityId === entity.id),
    };
  }

  return (
    <div>
      <PageHeading
        eyebrow="Structure / Entities"
        title="Entities & ownership"
        description="A directory of legal entities and the ownership intelligence behind them — direct holdings, effective paths, related assets and documents. All records are illustrative demonstration data."
        actions={<SyntheticNotice />}
      />
      <EntitiesWorkspace
        rows={rows}
        typeOptions={getEntityTypeOptions(dataset)}
        jurisdictionOptions={getJurisdictionOptions(dataset)}
        graph={graph}
        list={list}
        details={details}
      />
    </div>
  );
}
