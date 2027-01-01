"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import MagazineEditions from "../../components/MagazineEditions";

function EditionsContent() {
  const searchParams = useSearchParams();
  const initialIssueId = searchParams.get("issue");

  return (
    <main className="editions-page">
      <section className="page-hero editions-hero">
        <div className="container">
          <span className="eyebrow">Monthly KnewsMagloid</span>
          <h1>
            BrandKnew <em>Editions.</em>
          </h1>
          <p>
            Read every monthly edition of BrandKnew right in your browser or
            download the full digital magazine PDF.
          </p>
        </div>
      </section>

      <MagazineEditions mode="full" initialIssueId={initialIssueId} />
    </main>
  );
}

export default function EditionsPage() {
  return (
    <Suspense fallback={null}>
      <EditionsContent />
    </Suspense>
  );
}
