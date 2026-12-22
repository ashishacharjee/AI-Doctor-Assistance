"use client"

import React, { useEffect, useState } from "react"
import { ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"

interface PharmacyLinksProps {
  medicineName: string
  genericName?: string
}

interface Pharmacy {
  name: string
  webUrl: string
  appScheme?: string
  playStore?: string
  color: string
  textColor?: string
  logoText: string
}

const pharmacies: Pharmacy[] = [
  {
    name: "PharmEasy",
    webUrl: "https://pharmeasy.in/search/all?name={query}",
    appScheme: "pharmeasy://",
    playStore: "https://play.google.com/store/apps/details?id=com.pharmeasy",
    color: "#0D736E",
    logoText: "PE",
  },
  {
    name: "Netmeds",
    webUrl: "https://www.netmeds.com/catalogsearch/result?q={query}",
    appScheme: "netmeds://",
    playStore: "https://play.google.com/store/apps/details?id=com.netmeds.app",
    color: "#1D7A34",
    logoText: "NM",
  },
  {
    name: "Tata 1mg",
    webUrl: "https://www.1mg.com/search/all?name={query}",
    appScheme: "onemg://",
    playStore: "https://play.google.com/store/apps/details?id=com.aranoah.healthkart.plus",
    color: "#C9372C",
    logoText: "1mg",
  },
  {
    name: "Apollo Pharmacy",
    webUrl: "https://www.apollopharmacy.in/search-medicines/{query}",
    appScheme: "apollopharmacy://",
    playStore: "https://play.google.com/store/apps/details?id=com.apollopharmacy",
    color: "#0751A6",
    logoText: "AP",
  },
  {
    name: "Zeelab Pharmacy",
    webUrl: "https://www.zeelabpharmacy.com/search?q={query}",
    playStore: "https://play.google.com/store/apps/details?id=com.zeelabpharmacy",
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
  }
]

export function PharmacyLinks({ medicineName, genericName }: PharmacyLinksProps) {
  const [isMobile, setIsMobile] = useState(false)
  const [showInstant, setShowInstant] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent))
    }
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  const query = encodeURIComponent(genericName || medicineName)

  const handlePharmacyClick = (pharmacy: Pharmacy) => {
    const webLink = pharmacy.webUrl.replace("{query}", query)
    if (isMobile && pharmacy.appScheme && pharmacy.playStore) {
      // Try to open app, fallback to playstore
      const now = Date.now()
      setTimeout(() => {
        if (Date.now() - now < 2000) {
          window.location.href = pharmacy.playStore!
        }
      }, 1500)
      window.location.href = pharmacy.appScheme
    } else {
      window.open(webLink, "_blank")
    }
  }

  return (
    <div className={cn("w-full space-y-4")}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pharmacies.map((pharmacy) => (
          <button
            key={pharmacy.name}
            type="button"
            onClick={() => handlePharmacyClick(pharmacy)}
            className="press flex items-center justify-between rounded-2xl border border-border bg-surface/85 p-4 text-left transition-all hover:bg-muted/70 hover:shadow-md group"
          >
            <div className="flex items-center gap-4">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm shadow-sm"
                style={{ backgroundColor: pharmacy.color, color: pharmacy.textColor ?? "#FFFFFF" }}
              >
                {pharmacy.logoText}
              </div>
              <div className="flex flex-col">
                <span className="font-semibold text-foreground">{pharmacy.name}</span>
                <span className="text-xs text-muted-foreground">
                  {isMobile && pharmacy.appScheme ? "Open App" : "Search on Web"}
                </span>
              </div>
            </div>
            <ExternalLink className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
          </button>
        ))}
        
        {/* Instant Delivery Toggle Button */}
        <button
          onClick={() => setShowInstant(!showInstant)}
          className={cn(
            "flex items-center justify-between rounded-xl border border-orange-200/80 bg-gradient-to-r from-orange-50 to-purple-50 p-4 text-left transition-all hover:from-orange-100 hover:to-purple-100 hover:shadow-md dark:border-orange-500/30 dark:from-orange-950/50 dark:to-purple-950/50 dark:hover:from-orange-950/70 dark:hover:to-purple-950/70 group",
            showInstant && "ring-2 ring-orange-300 dark:ring-orange-500/50"
          )}
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-gradient-to-br from-orange-400 to-purple-500 text-white shadow-sm overflow-hidden p-2">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" className="w-6 h-6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <div className="flex flex-col">
              <span className="font-semibold text-foreground">Instant Delivery</span>
              <span className="text-xs text-muted-foreground">
                10-20 mins delivery
              </span>
            </div>
          </div>
          <svg 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            className={cn("w-5 h-5 text-muted-foreground transition-transform", showInstant && "rotate-180")} 
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
      </div>

      {showInstant && (
        <div className="pt-2 animate-in slide-in-from-top-4 fade-in duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {instantDeliveryApps.map((app) => (
              <button
                key={app.name}
                type="button"
                onClick={() => handlePharmacyClick(app)}
                className="press flex items-center justify-between rounded-2xl border border-border bg-surface/85 p-4 text-left transition-all hover:bg-muted/70 hover:shadow-md group"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-sm"
                    style={{ backgroundColor: app.color, color: app.textColor ?? "#FFFFFF" }}
                    aria-hidden="true"
                  >
                    {app.logoText}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-semibold text-foreground text-sm">{app.name}</span>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
              </button>
            ))}
          </div>
        </div>
      )}
      
      <p className="text-xs text-muted-foreground text-center italic mt-4">
        * Prices may vary. We do not sell medicines directly.
      </p>
    </div>
  )
}
