// Visible JEPS screens for the observed path. Never infer order from bundle IDs.
export const screens = [
  {
    title: "Request Details",
    fields: ["serviceType", "payorType"],
    instruction: "Select Next.",
  },
  {
    title: "Court Details",
    fields: [
      "courtLevel",
      "courtType",
      "judicialRegion",
      "province",
      "courtStation",
    ],
    instruction: "Check the office, then select Next.",
  },
  {
    title: "Case Details",
    fields: ["caseCategory", "caseType"],
    instruction:
      "Complete the required particulars privately on JEPS, then select Next.",
  },
  {
    title: "Personal Information",
    fields: ["partyType"],
    instruction:
      "Complete your personal details only on JEPS, then select Next.",
  },
  {
    title: "Basis of Fees",
    fields: ["withFeeExemption"],
    instruction: "Check your exemption status, then select Next.",
  },
  {
    title: "Assessment",
    fields: [],
    instruction:
      "Review TOTAL AMOUNT TO BE PAID (₱XX.XX is a placeholder). JEPS shows the actual amount. Select Proceed to Summary.",
  },
  {
    title: "Summary",
    fields: [],
    instruction:
      "Review the transaction and TOTAL AMOUNT (₱XX.XX is a placeholder). Stop here before Confirm.",
  },
];
