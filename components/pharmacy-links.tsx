"use client"

import React, { useState } from "react"
import { ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"
import { playGlassTap } from "@/lib/sound-effects"

interface PharmacyLinksProps {
  medicineName: string
  genericName?: string
}

interface Pharmacy {
  name: string
  webUrl: string
  color: string
  textColor?: string
  logoText: string
}

const pharmacies: Pharmacy[] = [
  {
    name: "PharmEasy",
    webUrl: "https://pharmeasy.in/search/all?name={query}",
    color: "#0D736E",
    logoText: "PE",
  },
  {
    name: "Netmeds",
    webUrl: "https://www.netmeds.com/catalogsearch/result?q={query}",
    color: "#1D7A34",
    logoText: "NM",
  },
  {
    name: "Tata 1mg",
    webUrl: "https://www.1mg.com/search/all?name={query}",
    color: "#C9372C",
    logoText: "1mg",
  },
  {
    name: "Apollo Pharmacy",
    webUrl: "https://www.apollopharmacy.in/search-medicines/{query}",
    color: "#0751A6",
    logoText: "AP",
  },
  {
    name: "Zeelab Pharmacy",
    webUrl: "https://www.zeelabpharmacy.com/search?q={query}",
    color: "#FF9800",
    textColor: "#17191C",
    logoText: "ZP",
  },
]

const instantDeliveryApps: Pharmacy[] = [
  {
    name: "Swiggy Instamart",
    webUrl: "https://www.swiggy.com/instamart/search?q={query}",
    color: "#FC8019",
    textColor: "#17191C",
    logoText: "SI",
  },
  {
    name: "Blinkit",
    webUrl: "https://blinkit.com/s/?q={query}",
    color: "#F8CB46",
    textColor: "#17191C",
    logoText: "BK",
  },
  {
    name: "Zepto",
    webUrl: "https://www.zeptonow.com/search?q={query}",
    color: "#4A00B4",
    logoText: "ZP",
  },
  {
    name: "Flipkart Minutes",
    webUrl: "https://www.flipkart.com/search?q={query}",
    color: "#1D5FCC",
    logoText: "FM",
  },
]

export function PharmacyLinks({ medicineName, genericName }: PharmacyLinksProps) {
  const [showInstant, setShowInstant] = useState(false)
  const query = encodeURIComponent(genericName || medicineName)

  return (
    <div className={cn("w-full space-y-4")}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
        {pharmacies.map((pharmacy) => {
          const webLink = pharmacy.webUrl.replace("{query}", query)
          return (
            <a
              key={pharmacy.name}
              href={webLink}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => playGlassTap()}
              className="press flex items-center justify-between rounded-2xl border border-border bg-surface/85 p-4 text-left transition-all hover:bg-muted/70 hover:shadow-md group"
            >
              <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                <div
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-sm sm:size-12"
                  style={{ backgroundColor: pharmacy.color, color: pharmacy.textColor ?? "#FFFFFF" }}
                >
                  {pharmacy.logoText}
                </div>
                <div className="min-w-0">
                  <div className="truncate font-semibold text-foreground">{pharmacy.name}</div>
                  <div className="text-xs text-muted-foreground">Order Online</div>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
            </a>
          )
        })}
      </div>

      <div className="pt-2">
        <button
          type="button"
          onClick={() => setShowInstant(!showInstant)}
          className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground flex items-center gap-1"
        >
          {showInstant ? "Hide Instant Delivery Options" : "Show Instant Delivery Apps (10-20 mins delivery)"}
        </button>

        {showInstant && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-3">
            {instantDeliveryApps.map((app) => {
              const webLink = app.webUrl.replace("{query}", query)
              return (
                <a
                  key={app.name}
                  href={webLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playGlassTap()}
                  className="press flex items-center justify-between rounded-2xl border border-border bg-surface/85 p-3 text-left transition-all hover:bg-muted/70 hover:shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-sm"
                      style={{ backgroundColor: app.color, color: app.textColor ?? "#FFFFFF" }}
                    >
                      {app.logoText}
                    </div>
                    <div>
                      <div className="font-medium text-sm text-foreground">{app.name}</div>
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                </a>
              )
            })}
          </div>
        )}
      </div>

      <p className="text-xs text-muted-foreground text-center mt-4">
        * Prices and availability vary. Verify prescription requirements before ordering.
      </p>
    </div>
  )
}
