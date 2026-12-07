import { useState } from "react";
import { Alert } from "@/components/atoms/alert";
import { Button } from "@/components/atoms/button";
import { Form } from "@/components/atoms/form";
import { Spinner } from "@/components/atoms/spinner";
import { CheckboxGroupField } from "@/components/molecules/checkbox-group-field";
import { FormField } from "@/components/molecules/form-field";
import { SegmentedField } from "@/components/molecules/segmented-field";
import { SelectField } from "@/components/molecules/select-field";
import { errorMessage, toApiError } from "@/helpers/api-error";
import type { QualificationInput, QuestionnaireState } from "@/types/public-lead";

/** Q1 option that excludes the apps: same code the API uses for "no apps yet". */
const NO_APPS = "NONE";

const OWN_VEHICLE = [
  { value: "yes", label: "Sim" },
  { value: "no", label: "Não, prefiro alugar" },
];

type QuestionnaireQualificationFormProps = {
  options: QuestionnaireState["options"];
  pending: boolean;
  error: unknown;
  onSubmit: (input: QualificationInput) => void;
};

/**
 * Step 1: the questions the SDR asks before showing the plans. The answers go
 * to the lead, so whoever talks to the customer later knows the profile.
 */
export function QuestionnaireQualificationForm({
  options,
  pending,
  error,
  onSubmit,
}: QuestionnaireQualificationFormProps) {
  const [apps, setApps] = useState<string[]>([]);
  const [otherApp, setOtherApp] = useState("");
  const [experience, setExperience] = useState("");
  const [income, setIncome] = useState("");
  const [ownVehicle, setOwnVehicle] = useState("yes");
  const fields = error ? (toApiError(error).fields ?? {}) : {};
  const noApps = apps.includes(NO_APPS);
  // "Ainda não trabalho" sits with the apps and clears them (and vice versa),
  // so the answers can't contradict each other ("Uber" + "não trabalho").
  const pickApps = (next: string[]) => {
    const justPickedNone = next.includes(NO_APPS) && !noApps;
    if (justPickedNone) {
      setApps([NO_APPS]);
      setOtherApp("");
      setExperience("");
      return;
    }
    setApps(next.filter((app) => app !== NO_APPS));
  };

  return (
    <Form
      noValidate
      className="space-y-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          workApps: noApps ? [] : [...apps, otherApp.trim()].filter(Boolean),
          appsExperience: noApps ? NO_APPS : experience,
          incomeType: income,
          wantsOwnVehicle: ownVehicle === "yes",
        });
      }}
    >
      <CheckboxGroupField
        label="1. Em quais aplicativos você trabalha hoje?"
        options={[
          ...options.workApps.map((app) => ({ value: app, label: app })),
          { value: NO_APPS, label: "Ainda não trabalho com aplicativo" },
        ]}
        value={apps}
        onChange={pickApps}
        error={fields.workApps}
      />
      {!noApps && (
        <FormField
          label="Outro aplicativo (opcional, só o nome)"
          placeholder="Ex.: InDrive"
          value={otherApp}
          onChange={(event) => setOtherApp(event.target.value)}
        />
      )}
      {!noApps && (
        <SelectField
          label="2. Há quanto tempo você trabalha com esses aplicativos?"
          placeholder="Selecione"
          value={experience}
          options={options.appsExperience.filter((option) => option.value !== NO_APPS)}
          onChange={setExperience}
          error={fields.appsExperience}
        />
      )}
      <SelectField
        label={`${noApps ? 2 : 3}. Essa é sua única fonte de renda ou é complementar?`}
        placeholder="Selecione"
        value={income}
        options={options.incomeType}
        onChange={setIncome}
        error={fields.incomeType}
      />
      <SegmentedField
        label={`${noApps ? 3 : 4}. Seu objetivo final é ter um veículo próprio?`}
        value={ownVehicle}
        options={OWN_VEHICLE}
        onChange={setOwnVehicle}
      />
      {error && !Object.keys(fields).length ? (
        <Alert>{errorMessage(error)}</Alert>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending && <Spinner className="text-primary-foreground" />}
        Ver os planos
      </Button>
    </Form>
  );
}
