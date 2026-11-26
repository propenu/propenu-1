"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HiChevronDown } from "react-icons/hi2";
import { MdLogout } from "react-icons/md";
import FilterDropdown from "@/ui/FilterDropdown";
import {
  clearServiceProviderAuth,
  providerLandingPath,
  providerServices,
  writeServiceProviderAuth,
  type ServiceProviderAuth,
} from "@/utilies/serviceProviderAuth";

type Props = {
  auth: ServiceProviderAuth;
  onClose?: () => void;
};

export default function ProviderGreeting({ auth, onClose }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const name = auth.fullName?.trim() || "Provider";
  const serviceName = auth.activeService ? providerServices[auth.activeService]?.name : "";
  const initial = name.charAt(0).toUpperCase() || "P";

  const logout = () => {
    clearServiceProviderAuth();
    onClose?.();
    setIsOpen(false);
    window.location.href = "/service-provider";
  };

  return (
    <div className="text-sm text-gray-700">
      <FilterDropdown
        backdropClassName="fixed inset-0 bg-black/45 z-40 transition-all duration-100"
        triggerLabel={
          <div
            className="flex min-w-0 cursor-pointer items-center gap-3 px-2 py-1 sm:px-3"
            onClick={() => setIsOpen(!isOpen)}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#27AE60] text-sm font-semibold text-[#26ad5f] shadow">
              {initial}
            </div>
            <div className="flex min-w-0 flex-1 flex-col items-start">
              <span className="block max-w-full truncate whitespace-nowrap text-sm capitalize text-gray-800">
                Hi, {name}
              </span>
              <span className="block max-w-full truncate whitespace-nowrap text-xs text-gray-500">
                {serviceName ? `${serviceName} provider` : "Service provider"}
              </span>
            </div>
            <div
              className={`shrink-0 text-gray-400 transition-transform duration-300 ${
                isOpen ? "rotate-180" : "rotate-0"
              }`}
            >
              <HiChevronDown className="h-4 w-4" />
            </div>
          </div>
        }
        width="w-56"
        align="left"
        showDoneButton={false}
        renderContent={(close) => (
          <div className="py-2">
            {auth.services?.length ? auth.services.map((service) => (
              <button
                key={service}
                type="button"
                onClick={() => {
                  if (service !== auth.activeService) writeServiceProviderAuth({ ...auth, activeService: service });
                  router.push(providerLandingPath(service));
                  close();
                  onClose?.();
                  setIsOpen(false);
                }}
                className="flex w-full cursor-pointer items-center rounded-md px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 focus:bg-gray-100"
              >
                {providerServices[service].name}
              </button>
            )) : (
              <button
                type="button"
                onClick={() => {
                  router.push(providerLandingPath());
                  close();
                  onClose?.();
                  setIsOpen(false);
                }}
                className="flex w-full cursor-pointer items-center rounded-md px-3 py-2 text-sm text-gray-700 transition hover:bg-gray-100 focus:bg-gray-100"
              >
                Service provider
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                close();
                logout();
              }}
              className="flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-sm text-red-600 transition hover:bg-red-50 focus:bg-red-50"
            >
              <span>Logout</span>
              <MdLogout className="h-4 w-4 text-red-500" />
            </button>
          </div>
        )}
      />
    </div>
  );
}
