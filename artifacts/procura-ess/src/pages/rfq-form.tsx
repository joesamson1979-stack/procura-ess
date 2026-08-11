import { useSearch } from "wouter";
import ResidentialRfqForm from "./rfq-form-residential";
import CommercialRfqForm from "./rfq-form-commercial";

export default function RfqFormPage() {
  const search = useSearch();
  const isCommercial = new URLSearchParams(search).get("type") === "commercial";
  return isCommercial ? <CommercialRfqForm /> : <ResidentialRfqForm />;
}
