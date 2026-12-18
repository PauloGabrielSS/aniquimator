import React from "react";
import Layout from "../Layout";
import PageSkeleton from "../shell/PageSkeleton";

/** Espera de uma página inteira, com o contorno do que vai abrir. */
export default function LoadingPage({ kind }) {
  return (
    <Layout loading={true}>
      <PageSkeleton kind={kind} />
    </Layout>
  );
}
