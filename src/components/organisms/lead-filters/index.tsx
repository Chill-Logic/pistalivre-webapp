import { Col, Row } from "@/components/atoms/grid";
import { FilterSelect } from "@/components/molecules/filter-select";
import { SearchInput } from "@/components/molecules/search-input";
import type { LeadFilters as Filters } from "@/types/crm";

const TEST_OPTIONS = [
  { value: "test", label: "Só de teste" },
  { value: "all", label: "Reais e de teste" },
];

const QUALITY_OPTIONS = [
  { value: "SUSPECT", label: "Só suspeitos" },
  { value: "FLAGGED", label: "Com alerta" },
];

type LeadFiltersProps = {
  filters: Filters;
  onSearch: (value: string) => void;
  onTestChange: (value: string) => void;
  onQualityChange: (value: string) => void;
};

export function LeadFilters({
  filters,
  onSearch,
  onTestChange,
  onQualityChange,
}: LeadFiltersProps) {
  return (
    <Row className="gap-y-2">
      <Col md={6}>
        <SearchInput
          value={filters.q}
          onSearch={onSearch}
          placeholder="Buscar por nome, telefone ou e-mail"
        />
      </Col>
      <Col md={3}>
        <FilterSelect
          label="Qualidade"
          value={filters.quality}
          allLabel="Qualquer qualidade"
          options={QUALITY_OPTIONS}
          onChange={onQualityChange}
        />
      </Col>
      <Col md={3}>
        <FilterSelect
          label="Leads de teste"
          value={filters.test}
          allLabel="Só leads reais"
          options={TEST_OPTIONS}
          onChange={onTestChange}
        />
      </Col>
    </Row>
  );
}
