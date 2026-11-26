"use client";

import { useRouter } from "next/navigation";

const registrationPaths = {
  home_loan: "/service-provider/register",
  interior: "/service-provider/register?service=interior",
  construction: "/service-provider/register?service=construction",
};

type AvailableService = keyof typeof registrationPaths;

export default function ServiceSelect({
  service,
  className,
  disabled,
}: {
  service: AvailableService;
  className: string;
  disabled: boolean;
}) {
  const router = useRouter();

  return (
    <select
      value={service}
      className={className}
      disabled={disabled}
      onChange={(event) => {
        const selected = event.target.value;
        if (selected === "home_loan" || selected === "interior" || selected === "construction") {
          router.push(registrationPaths[selected]);
        }
      }}
    >
      <option value="home_loan">Home Loan Service</option>
      <option value="interior">Interior Design Service</option>
      <option value="construction">Construction Service</option>
      <option value="home_care" disabled>Home Care (Coming soon)</option>
    </select>
  );
}
