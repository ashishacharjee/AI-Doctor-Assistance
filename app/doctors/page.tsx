"use client"

import React, { Suspense, useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  Activity,
  Baby,
  Bone,
  Brain,
  Building2,
  Calendar,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Heart,
  MapPin,
  MoreHorizontal,
  Phone,
  Search,
  SlidersHorizontal,
  Star,
  Stethoscope,
  X,
} from "lucide-react"
import {
  GlassActionButton,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassSlideToConfirm,
} from "@/components/liquid-glass"
import { GlassDateReel } from "@/components/liquid-glass/glass-date-reel"
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog"
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu"
import { GlassInput, GlassInputError } from "@/components/liquid-glass/glass-input"
import {
  GlassMenu,
  GlassMenuCheckboxItem,
  GlassMenuContent,
  GlassMenuGroup,
  GlassMenuLabel,
  GlassMenuRadioGroup,
  GlassMenuRadioItem,
  GlassMenuSeparator,
  GlassMenuTrigger,
} from "@/components/liquid-glass/glass-menu"
import { GlassSelect } from "@/components/liquid-glass/glass-select"
import { toast } from "@/components/liquid-glass/glass-toast"
import { createDateInputController } from "@ui-sdk/react/date-input"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Badge } from "@/components/ui/badge"
import { Navbar } from "@/components/navbar"
import { SiteFooter } from "@/components/site-footer"
import { ArchitecturalGrid } from "@/components/architectural-grid"
import { useSiteControls } from "@/components/providers"
import {
  cancelAppointmentInSupabase,
  loadDoctorsFromSupabase,
  loadHospitalsFromSupabase,
  loadSessionAppointments,
  upsertAppointmentInSupabase,
} from "@/lib/supabase/database"
import { playSoftAlert, playSuccessChime } from "@/lib/sound-effects"

interface Doctor {
  id: string
  name: string
  specialty: string
  qualification: string
  experience: string
  rating: number
  reviews: number
  location: string
  hospital: string
  consultationFee: string
  availability: string
  languages: string[]
  image: string
  phone: string
  googleUrl: string
}

interface Specialty {
  name: string
  icon: React.ReactNode
  description: string
}

type Hospital = {
  name: string
  city: string
  image: string
  googleUrl: string
}

const hospitals: Hospital[] = [
  { name: "Apollo Gleneagles Hospital", city: "Kolkata", image: "/images/hospitals/apollo-gleneagles.png", googleUrl: "https://www.google.com/search?q=Apollo+Gleneagles+Hospital+Kolkata" },
  { name: "AMRI Hospital Dhakuria", city: "Kolkata", image: "/images/hospitals/amri-dhakuria.png", googleUrl: "https://www.google.com/search?q=AMRI+Hospital+Dhakuria+Kolkata" },
  { name: "Fortis Hospital Anandapur", city: "Kolkata", image: "/images/hospitals/fortis-anandapur.png", googleUrl: "https://www.google.com/search?q=Fortis+Hospital+Anandapur+Kolkata" },
  { name: "Belle Vue Clinic", city: "Kolkata", image: "/images/hospitals/belle-vue.png", googleUrl: "https://www.google.com/search?q=Belle+Vue+Clinic+Kolkata" },
]

const sampleDoctors: Doctor[] = [
  {
    id: "1",
    name: "Dr. Rajesh Kumar",
    specialty: "Cardiology",
    qualification: "MD, DM Cardiology",
    experience: "15 years",
    rating: 4.8,
    reviews: 245,
    location: "Salt Lake, Kolkata",
    hospital: "Apollo Gleneagles Hospital",
    consultationFee: "₹800-1200",
    availability: "Mon-Sat 10AM-6PM",
    languages: ["English", "Hindi", "Bengali"],
    image: "/placeholder-user.jpg",
    phone: "+913323203040",
    googleUrl: "https://www.google.com/search?q=Dr.+Rajesh+Kumar+Cardiologist+Apollo+Gleneagles+Kolkata",
  },
  {
    id: "2",
    name: "Dr. Priya Sharma",
    specialty: "Neurology",
    qualification: "MD, DM Neurology",
    experience: "12 years",
    rating: 4.9,
    reviews: 189,
    location: "Park Street, Kolkata",
    hospital: "AMRI Hospital",
    consultationFee: "₹900-1500",
    availability: "Tue-Sun 9AM-5PM",
    languages: ["English", "Hindi", "Bengali"],
    image: "/placeholder-user.jpg",
    phone: "+913366063800",
    googleUrl: "https://www.google.com/search?q=Dr.+Priya+Sharma+Neurologist+AMRI+Kolkata",
  },
  {
    id: "3",
    name: "Dr. Amit Banerjee",
    specialty: "Ophthalmology",
    qualification: "MS Ophthalmology",
    experience: "18 years",
    rating: 4.7,
    reviews: 312,
    location: "Ballygunge, Kolkata",
    hospital: "Sankara Nethralaya",
    consultationFee: "₹600-1000",
    availability: "Mon-Fri 11AM-7PM",
    languages: ["English", "Bengali", "Hindi"],
    image: "/placeholder-user.jpg",
    phone: "+913322001234",
    googleUrl: "https://www.google.com/search?q=Dr.+Amit+Banerjee+Ophthalmology+Sankara+Nethralaya+Kolkata",
  },
  {
    id: "4",
    name: "Dr. Sunita Das",
    specialty: "Pediatrics",
    qualification: "MD Pediatrics",
    experience: "10 years",
    rating: 4.6,
    reviews: 156,
    location: "New Town, Kolkata",
    hospital: "Fortis Hospital",
    consultationFee: "₹500-800",
    availability: "Mon-Sat 2PM-8PM",
    languages: ["English", "Bengali"],
    image: "/placeholder-user.jpg",
    phone: "+913366284444",
    googleUrl: "https://www.google.com/search?q=Dr.+Sunita+Das+Pediatrician+Fortis+Kolkata",
  },
  {
    id: "5",
    name: "Dr. Vikram Singh",
    specialty: "Orthopedics",
    qualification: "MS Orthopedics",
    experience: "20 years",
    rating: 4.8,
    reviews: 278,
    location: "Howrah, Kolkata",
    hospital: "Belle Vue Clinic",
    consultationFee: "₹700-1100",
    availability: "Mon-Sat 10AM-4PM",
    languages: ["English", "Hindi", "Bengali"],
    image: "/placeholder-user.jpg",
    phone: "+913324567890",
    googleUrl: "https://www.google.com/search?q=Dr.+Vikram+Singh+Orthopedics+Belle+Vue+Kolkata",
  },
  {
    id: "6",
    name: "Dr. Anita Roy",
    specialty: "General Medicine",
    qualification: "MBBS, MD",
    experience: "8 years",
    rating: 4.5,
    reviews: 134,
    location: "Jadavpur, Kolkata",
    hospital: "Ruby General Hospital",
    consultationFee: "₹400-600",
    availability: "Daily 9AM-9PM",
    languages: ["English", "Bengali", "Hindi"],
    image: "/placeholder-user.jpg",
    phone: "+913340610400",
    googleUrl: "https://www.google.com/search?q=Dr.+Anita+Roy+General+Medicine+Ruby+General+Kolkata",
  },
  {
    id: "7",
    name: "Dr. Sandeep Ghosh",
    specialty: "Cardiology",
    qualification: "MD, DM Cardiology",
    experience: "17 years",
    rating: 4.7,
    reviews: 210,
    location: "Alipore, Kolkata",
    hospital: "Woodlands Hospital",
    consultationFee: "₹900-1400",
    availability: "Mon-Sat 10AM-5PM",
    languages: ["English", "Bengali", "Hindi"],
    image: "/placeholder-user.jpg",
    phone: "+913324544000",
    googleUrl: "https://www.google.com/search?q=Dr.+Sandeep+Ghosh+Cardiologist+Woodlands+Kolkata",
  },
  {
    id: "8",
    name: "Dr. Rupa Sen",
    specialty: "Neurology",
    qualification: "MD, DM Neurology",
    experience: "14 years",
    rating: 4.8,
    reviews: 198,
    location: "Bhowanipore, Kolkata",
    hospital: "SSKM Hospital",
    consultationFee: "₹700-1200",
    availability: "Mon-Fri 12PM-6PM",
    languages: ["English", "Bengali", "Hindi"],
    image: "/placeholder-user.jpg",
    phone: "+913322283541",
    googleUrl: "https://www.google.com/search?q=Dr.+Rupa+Sen+Neurologist+SSKM+Kolkata",
  },
  {
    id: "9",
    name: "Dr. Abhishek Dutta",
    specialty: "Orthopedics",
    qualification: "MS Orthopedics",
    experience: "13 years",
    rating: 4.6,
    reviews: 175,
    location: "Dum Dum, Kolkata",
    hospital: "ILS Hospital",
    consultationFee: "₹600-900",
    availability: "Tue-Sat 10AM-2PM",
    languages: ["English", "Hindi", "Bengali"],
    image: "/placeholder-user.jpg",
    phone: "+913326627000",
    googleUrl: "https://www.google.com/search?q=Dr.+Abhishek+Dutta+Orthopedics+ILS+Kolkata",
  },
  {
    id: "10",
    name: "Dr. Meenakshi Pal",
    specialty: "Ophthalmology",
    qualification: "MS Ophthalmology",
    experience: "16 years",
    rating: 4.8,
    reviews: 240,
    location: "Salt Lake, Kolkata",
    hospital: "Narayana Nethralaya",
    consultationFee: "₹700-1000",
    availability: "Mon-Sat 9AM-3PM",
    languages: ["English", "Bengali", "Hindi"],
    image: "/placeholder-user.jpg",
    phone: "+913366268888",
    googleUrl: "https://www.google.com/search?q=Dr.+Meenakshi+Pal+Ophthalmology+Narayana+Kolkata",
  },
  {
    id: "11",
    name: "Dr. Ananya Gupta",
    specialty: "Dermatology",
    qualification: "MD Dermatology",
    experience: "9 years",
    rating: 4.7,
    reviews: 182,
    location: "New Alipore, Kolkata",
    hospital: "Kothari Medical Centre",
    consultationFee: "₹600-800",
    availability: "Mon-Sat 11AM-5PM",
    languages: ["English", "Hindi"],
    image: "/placeholder-user.jpg",
    phone: "+913340127000",
    googleUrl: "https://www.google.com/search?q=Dr.+Ananya+Gupta+Dermatologist+Kothari+Kolkata",
  },
  {
    id: "12",
    name: "Dr. Rohan Kapoor",
    specialty: "Psychiatry",
    qualification: "MD Psychiatry",
    experience: "15 years",
    rating: 4.9,
    reviews: 320,
    location: "Gariahat, Kolkata",
    hospital: "Medica Superspecialty Hospital",
    consultationFee: "₹1000-1500",
    availability: "Wed-Sun 10AM-6PM",
    languages: ["English", "Bengali", "Hindi"],
    image: "/placeholder-user.jpg",
    phone: "+913366520000",
    googleUrl: "https://www.google.com/search?q=Dr.+Rohan+Kapoor+Psychiatrist+Medica+Kolkata",
  },
  {
    id: "13",
    name: "Dr. Subhash Chandra",
    specialty: "Endocrinology",
    qualification: "MD, DM Endocrinology",
    experience: "22 years",
    rating: 4.6,
    reviews: 415,
    location: "Mukundapur, Kolkata",
    hospital: "Rabindranath Tagore International",
    consultationFee: "₹800-1200",
    availability: "Mon-Sat 9AM-4PM",
    languages: ["English", "Bengali"],
    image: "/placeholder-user.jpg",
    phone: "+913361220222",
    googleUrl: "https://www.google.com/search?q=Dr.+Subhash+Chandra+Endocrinologist+RTIICS+Kolkata",
  },
  {
    id: "14",
    name: "Dr. Koushik Roy",
    specialty: "Gastroenterology",
    qualification: "MD, DM Gastroenterology",
    experience: "14 years",
    rating: 4.8,
    reviews: 210,
    location: "Salt Lake, Kolkata",
    hospital: "AMRI Hospital",
    consultationFee: "₹900-1300",
    availability: "Tue-Sat 10AM-5PM",
    languages: ["English", "Bengali", "Hindi"],
    image: "/placeholder-user.jpg",
    phone: "+913366063800",
    googleUrl: "https://www.google.com/search?q=Dr.+Koushik+Roy+Gastroenterologist+AMRI+Kolkata",
  },
  {
    id: "15",
    name: "Dr. Suman Das",
    specialty: "Nephrology",
    qualification: "MD, DM Nephrology",
    experience: "16 years",
    rating: 4.7,
    reviews: 185,
    location: "Anandapur, Kolkata",
    hospital: "Fortis Hospital",
    consultationFee: "₹800-1500",
    availability: "Mon-Fri 11AM-7PM",
    languages: ["English", "Bengali"],
    image: "/placeholder-user.jpg",
    phone: "+913366284444",
    googleUrl: "https://www.google.com/search?q=Dr.+Suman+Das+Nephrologist+Fortis+Kolkata",
  },
]

const specialties: Specialty[] = [
  { name: "Cardiology", icon: <Heart className="h-5 w-5" />, description: "Heart and cardiovascular system specialists" },
  { name: "Neurology", icon: <Brain className="h-5 w-5" />, description: "Brain and nervous system specialists" },
  { name: "Ophthalmology", icon: <Eye className="h-5 w-5" />, description: "Eye and vision care specialists" },
  { name: "Orthopedics", icon: <Bone className="h-5 w-5" />, description: "Bone, joint, and muscle specialists" },
  { name: "Pediatrics", icon: <Baby className="h-5 w-5" />, description: "Children's health specialists" },
  { name: "General Medicine", icon: <Activity className="h-5 w-5" />, description: "Primary care and general health" },
  { name: "Dermatology", icon: <Star className="h-5 w-5" />, description: "Skin, hair, and nail specialists" },
  { name: "Psychiatry", icon: <Brain className="h-5 w-5" />, description: "Mental health and therapy" },
  { name: "Endocrinology", icon: <Activity className="h-5 w-5" />, description: "Hormone and diabetes care" },
  { name: "Gastroenterology", icon: <Activity className="h-5 w-5" />, description: "Digestive system specialists" },
  { name: "Nephrology", icon: <Stethoscope className="h-5 w-5" />, description: "Kidney care and diseases" },
]

const generateMockDoctors = (query: string): Doctor[] => {
  const locationName = query.charAt(0).toUpperCase() + query.slice(1)
  return [
    {
      id: `mock-1-${locationName}`,
      name: "Dr. Priya Sharma",
      specialty: "Cardiology",
      qualification: "MD, DM Cardiology",
      experience: "15 years",
      rating: 4.8,
      reviews: 320,
      location: locationName,
      hospital: `Apollo Heart Center ${locationName}`,
      consultationFee: "₹800-1200",
      availability: "Mon-Sat 10AM-5PM",
      languages: ["English", "Hindi"],
      image: "/placeholder-user.jpg",
      phone: "+919876543210",
      googleUrl: `https://www.google.com/search?q=Dr.+Priya+Sharma+Cardiologist+in+${encodeURIComponent(locationName)}`,
    },
    {
      id: `mock-2-${locationName}`,
      name: "Dr. Rajesh Patel",
      specialty: "Dermatology",
      qualification: "MD Dermatology",
      experience: "12 years",
      rating: 4.7,
      reviews: 195,
      location: locationName,
      hospital: `Skin & Care Clinic ${locationName}`,
      consultationFee: "₹600-1000",
      availability: "Mon-Fri 9AM-4PM",
      languages: ["English", "Hindi"],
      image: "/placeholder-user.jpg",
      phone: "+919876543211",
      googleUrl: `https://www.google.com/search?q=Dr.+Rajesh+Patel+Dermatologist+in+${encodeURIComponent(locationName)}`,
    },
    {
      id: `mock-3-${locationName}`,
      name: "Dr. Rahul Verma",
      specialty: "General Medicine",
      qualification: "MBBS, MD",
      experience: "14 years",
      rating: 4.6,
      reviews: 230,
      location: locationName,
      hospital: `City General Hospital ${locationName}`,
      consultationFee: "₹400-600",
      availability: "Daily 8AM-8PM",
      languages: ["English", "Hindi"],
      image: "/placeholder-user.jpg",
      phone: "+919876543217",
      googleUrl: `https://www.google.com/search?q=Dr.+Rahul+Verma+General+Physician+in+${encodeURIComponent(locationName)}`,
    },
  ]
}

const pad = (n: number) => String(n).padStart(2, "0")
const toIso = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
const presetDate = (daysAhead: number, hour: number) => {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  d.setHours(hour, 0, 0, 0)
  return toIso(d)
}

const VISIT_MODES = [
  { value: "in-person", label: "In-Person Clinic Visit" },
  { value: "video", label: "Video Teleconsultation" },
  { value: "followup", label: "Follow-up Review" },
]

export default function DoctorsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <Navbar />
          <div className="mx-auto max-w-4xl px-4 py-20 text-center text-muted-foreground">Loading doctors...</div>
        </div>
      }
    >
      <DoctorsPageContent />
    </Suspense>
  )
}

function DoctorsPageContent() {
  const searchParams = useSearchParams()
  const { openEmergency } = useSiteControls()

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSpecialty, setSelectedSpecialty] = useState<string | null>(null)
  const [directoryDoctors, setDirectoryDoctors] = useState<Doctor[]>(sampleDoctors)
  const [directoryHospitals, setDirectoryHospitals] = useState<Hospital[]>(hospitals)
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>(sampleDoctors.slice(0, 6))
  const [sortBy, setSortBy] = useState<"rating" | "fee" | "experience">("rating")
  const [hindiOnly, setHindiOnly] = useState(false)
  const [bengaliOnly, setBengaliOnly] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const doctorsRef = useRef<HTMLDivElement>(null)

  // Booking Dialog state
  const [bookingDoctor, setBookingDoctor] = useState<Doctor | null>(null)
  const [bookedSlots, setBookedSlots] = useState<
    Record<string, { when: string; iso?: string; mode: string; patient: string; phone?: string }>
  >({})
  const bookingsHydratedRef = useRef(false)
  const nameFieldRef = useRef<HTMLDivElement>(null)
  const [patientName, setPatientName] = useState("")
  const [patientPhone, setPatientPhone] = useState("")
  const [visitMode, setVisitMode] = useState<string | null>("in-person")
  const [nameError, setNameError] = useState(false)
  const [reelController] = useState(() => createDateInputController())
  const [bookingInitialSlot, setBookingInitialSlot] = useState<string>(() => presetDate(1, 10))
  const [selectedSlotIso, setSelectedSlotIso] = useState<string | null>(() => presetDate(1, 10))

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ai-doc-bookings-v1")
      if (saved) {
        const parsed = JSON.parse(saved)
        if (parsed && typeof parsed === "object") {
          setBookedSlots(parsed)
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      bookingsHydratedRef.current = true
    }

    let active = true
    void loadSessionAppointments().then((remote) => {
      if (!active || !remote || Object.keys(remote).length === 0) return
      setBookedSlots((prev) => ({ ...prev, ...remote }))
    })
    void loadDoctorsFromSupabase().then((rows) => {
      if (!active || !rows || rows.length === 0) return
      const mapped: Doctor[] = rows.map((r) => ({
        id: r.external_id,
        name: r.name,
        specialty: r.specialty,
        qualification: r.qualification,
        experience: r.experience_label,
        rating: Number(r.rating),
        reviews: Number(r.reviews_count),
        location: r.location,
        hospital: r.hospital_name,
        consultationFee: r.consultation_fee,
        availability: r.availability,
        languages: r.languages,
        image: r.image_url || "/placeholder-user.jpg",
        phone: r.phone,
        googleUrl: r.google_url,
      }))
      setDirectoryDoctors(mapped)
      if (!searchQuery && !selectedSpecialty) {
        setFilteredDoctors(mapped.slice(0, 6))
      }
    })
    void loadHospitalsFromSupabase().then((rows) => {
      if (!active || !rows || rows.length === 0) return
      setDirectoryHospitals(
        rows.slice(0, 4).map((h) => ({
          name: h.name,
          city: h.city,
          image: h.image_url || "/images/hospitals/apollo-gleneagles.png",
          googleUrl: h.google_url,
        })),
      )
    })
    return () => {
      active = false
    }
    // Hydrate directory & session appointments once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!bookingsHydratedRef.current) return
    try {
      window.localStorage.setItem("ai-doc-bookings-v1", JSON.stringify(bookedSlots))
    } catch {
      // Ignore storage quota errors
    }
  }, [bookedSlots])

  const commonLocations = [
    "Kolkata",
    "Delhi",
    "Mumbai",
    "Bangalore",
    "Chennai",
    "Hyderabad",
    "Cardiology",
    "Neurology",
    "Orthopedics",
    "Pediatrics",
    "Dermatology",
  ]

  const parseFee = (fee: string) => {
    const m = /\d+/.exec(fee)
    return m ? Number(m[0]) : 999
  }
  const parseExp = (exp: string) => {
    const m = /\d+/.exec(exp)
    return m ? Number(m[0]) : 0
  }

  const applySortAndFilter = (list: Doctor[]) => {
    let out = list.filter((d) => {
      if (hindiOnly && !d.languages.includes("Hindi")) return false
      if (bengaliOnly && !d.languages.includes("Bengali")) return false
      return true
    })
    if (sortBy === "rating") out = [...out].sort((a, b) => b.rating - a.rating)
    else if (sortBy === "fee") out = [...out].sort((a, b) => parseFee(a.consultationFee) - parseFee(b.consultationFee))
    else if (sortBy === "experience") out = [...out].sort((a, b) => parseExp(b.experience) - parseExp(a.experience))
    return out
  }

  const performSearch = React.useCallback((overrideQuery?: string) => {
    const q = (overrideQuery ?? "").trim()
    if (!q) {
      setFilteredDoctors(directoryDoctors)
      setSelectedSpecialty(null)
      return
    }

    let results = directoryDoctors.filter(
      (d) =>
        d.name.toLowerCase().includes(q.toLowerCase()) ||
        d.specialty.toLowerCase().includes(q.toLowerCase()) ||
        d.hospital.toLowerCase().includes(q.toLowerCase()) ||
        d.location.toLowerCase().includes(q.toLowerCase()),
    )

    if (results.length === 0 && q.length > 1) {
      results = generateMockDoctors(q)
    }

    setFilteredDoctors(results)
    setSelectedSpecialty(null)
    setTimeout(() => {
      doctorsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 100)
  }, [directoryDoctors])

  const handleSearch = (overrideQuery?: string) => {
    performSearch(overrideQuery ?? searchQuery)
  }

  useEffect(() => {
    const q = searchParams.get("q")
    if (q) {
      setSearchQuery(q)
      performSearch(q)
    }
  }, [searchParams, performSearch])

  const handleSpecialtyClick = (name: string) => {
    if (selectedSpecialty === name) {
      setSelectedSpecialty(null)
      setFilteredDoctors(directoryDoctors.slice(0, 6))
      return
    }
    setSelectedSpecialty(name)
    const matches = directoryDoctors.filter((d) => d.specialty === name)
    setFilteredDoctors(matches.length > 0 ? matches : generateMockDoctors(name))
    setTimeout(() => {
      doctorsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 100)
  }

  const visibleDoctors = applySortAndFilter(filteredDoctors)

  const openBooking = (doc: Doctor) => {
    const existing = bookedSlots[doc.id]
    const initialSlot = existing?.iso || presetDate(1, 10)
    setBookingInitialSlot(initialSlot)
    setSelectedSlotIso(initialSlot)
    setPatientName(existing?.patient ?? "")
    setPatientPhone(existing?.phone ?? "")
    setVisitMode(existing?.mode ?? "in-person")
    setNameError(false)
    setBookingDoctor(doc)
  }

  useEffect(() => {
    if (bookingDoctor) {
      reelController.setValue(bookingInitialSlot)
    }
  }, [bookingDoctor, bookingInitialSlot, reelController])

  const applyPresetSlot = (daysAhead: number, hour: number) => {
    const next = presetDate(daysAhead, hour)
    setSelectedSlotIso(next)
    reelController.setValue(next)
  }

  const cancelBooking = (docId: string, docName: string) => {
    setBookedSlots((prev) => {
      const copy = { ...prev }
      delete copy[docId]
      return copy
    })
    void cancelAppointmentInSupabase(docId)
    playSoftAlert()
    toast.info(`Cancelled appointment with ${docName}`)
  }

  const confirmBooking = async () => {
    if (!bookingDoctor) return
    if (!patientName.trim()) {
      setNameError(true)
      nameFieldRef.current?.querySelector("input")?.focus()
      playSoftAlert()
      toast.warning("Please enter your name before confirming")
      throw new Error("Patient name is required")
    }

    await new Promise((r) => setTimeout(r, 220))
    const activeIso = selectedSlotIso || reelController.getValue() || bookingInitialSlot
    const formattedWhen = activeIso
      ? new Date(activeIso).toLocaleString(undefined, {
          weekday: "short",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })
      : "Next available slot"

    const docId = bookingDoctor.id
    const docName = bookingDoctor.name
    const hospName = bookingDoctor.hospital
    const wasBooked = Boolean(bookedSlots[docId])
    const entry = {
      when: formattedWhen,
      iso: activeIso,
      mode: visitMode ?? "in-person",
      patient: patientName.trim(),
      phone: patientPhone.trim(),
    }

    setBookedSlots((prev) => ({
      ...prev,
      [docId]: entry,
    }))
    void upsertAppointmentInSupabase({
      doctorExternalId: docId,
      doctorName: docName,
      hospitalName: hospName,
      record: entry,
      isReschedule: wasBooked,
    })

    setBookingDoctor(null)
    playSuccessChime()
    toast.success(`Appointment confirmed with ${docName}`, {
      description: `${formattedWhen} (${visitMode ?? "in-person"})`,
      action: {
        label: "Cancel",
        onAction: () => cancelBooking(docId, docName),
      },
    })
  }

  return (
    <div className="min-h-screen bg-transparent text-foreground">
      <Navbar />

      <main className="mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail px-3.5 py-8 sm:w-[calc(100%-3rem)] sm:px-8 sm:py-12 space-y-10">
        {/* Header & Search */}
        <header className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface/85 p-6 shadow-sm backdrop-blur-md sm:p-8">
          <ArchitecturalGrid cols={13} rows={5} className="opacity-45" />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="mb-2 inline-flex items-center gap-2">
                <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-violet-600 px-2.5 text-xs font-semibold text-white">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-violet-200" />
                  17+
                </span>
                <span className="text-xs font-medium text-muted-foreground">Specialists & Instant Slot Booking</span>
              </div>
              <h1 className="font-serif text-3xl tracking-tight text-foreground sm:text-4xl">
                Doctors & Hospitals
              </h1>
            </div>

            {/* Filter & Sort GlassMenu */}
            <GlassMenu>
              <GlassMenuTrigger className="h-10 gap-2 px-4 text-sm">
                <SlidersHorizontal />
                Filter &amp; Sort
              </GlassMenuTrigger>
              <GlassMenuContent align="end" className="min-w-56 dark:text-white">
                <GlassMenuGroup>
                  <GlassMenuLabel>Sort Doctors By</GlassMenuLabel>
                  <GlassMenuRadioGroup value={sortBy} onValueChange={(v) => setSortBy(v as typeof sortBy)}>
                    <GlassMenuRadioItem value="rating">Highest Rating</GlassMenuRadioItem>
                    <GlassMenuRadioItem value="fee">Lowest Fee</GlassMenuRadioItem>
                    <GlassMenuRadioItem value="experience">Most Experienced</GlassMenuRadioItem>
                  </GlassMenuRadioGroup>
                </GlassMenuGroup>
                <GlassMenuSeparator />
                <GlassMenuGroup>
                  <GlassMenuLabel>Languages</GlassMenuLabel>
                  <GlassMenuCheckboxItem value="hindi" checked={hindiOnly} onCheckedChange={setHindiOnly}>
                    Speaks Hindi
                  </GlassMenuCheckboxItem>
                  <GlassMenuCheckboxItem value="bengali" checked={bengaliOnly} onCheckedChange={setBengaliOnly}>
                    Speaks Bengali
                  </GlassMenuCheckboxItem>
                </GlassMenuGroup>
              </GlassMenuContent>
            </GlassMenu>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <GlassInput
                size="lg"
                value={searchQuery}
                onValueChange={(val) => {
                  setSearchQuery(val)
                  setSuggestions(
                    val.trim()
                      ? commonLocations.filter((l) => l.toLowerCase().includes(val.toLowerCase())).slice(0, 5)
                      : [],
                  )
                }}
                start={<Search className="size-4" />}
                placeholder="Search doctors by specialty, hospital, or city (Kolkata, Mumbai, Delhi...)"
                clearLabel="Clear doctor search"
                className="w-full"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    setSuggestions([])
                    handleSearch()
                  }
                }}
              />
              {suggestions.length > 0 && (
                <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-border bg-popover/95 shadow-lg backdrop-blur-xl">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSearchQuery(s)
                        setSuggestions([])
                        handleSearch(s)
                      }}
                      className="block w-full px-4 py-2.5 text-left text-sm text-foreground hover:bg-muted"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <GlassActionButton
              size="lg"
              material="tinted"
              className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
              pendingLabel="Finding"
              successLabel="Found"
              resetAfter={1000}
              onAction={() => handleSearch()}
            >
              Find Doctors
            </GlassActionButton>
          </div>
        </header>

        {/* Browse by Specialty */}
        <section>
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl tracking-tight text-foreground sm:text-3xl">Browse by Specialty</h2>
            {selectedSpecialty && (
              <GlassButton size="sm" onClick={() => handleSpecialtyClick(selectedSpecialty)} icon={<X />} iconPosition="start">
                Clear {selectedSpecialty}
              </GlassButton>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {specialties.map((spec) => {
              const active = selectedSpecialty === spec.name
              return (
                <button
                  key={spec.name}
                  type="button"
                  onClick={() => handleSpecialtyClick(spec.name)}
                  className={`press flex items-center gap-4 rounded-2xl border p-5 text-left transition-all ${
                    active
                      ? "border-foreground bg-foreground text-background shadow-md"
                      : "border-border bg-surface/85 text-foreground hover:bg-muted/70"
                  }`}
                >
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${
                      active ? "bg-background/15 text-background" : "bg-muted text-foreground"
                    }`}
                  >
                    {spec.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{spec.name}</span>
                    <span className={`block text-xs ${active ? "opacity-80" : "text-muted-foreground"}`}>
                      {spec.description}
                    </span>
                  </span>
                  <ChevronDown className={`size-4 shrink-0 transition-transform ${active ? "rotate-180" : ""}`} />
                </button>
              )
            })}
          </div>
        </section>

        {/* Doctors Results */}
        <section ref={doctorsRef}>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl tracking-tight text-foreground sm:text-3xl">
              {selectedSpecialty ? `${selectedSpecialty} Specialists` : searchQuery ? `Results for "${searchQuery}"` : "Featured Specialists"}
            </h2>
            <Badge variant="secondary" className="rounded-full px-3 py-1">
              {visibleDoctors.length} doctor{visibleDoctors.length === 1 ? "" : "s"}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {visibleDoctors.map((doc) => {
              const booked = bookedSlots[doc.id]
              return (
                <div
                  key={doc.id}
                  className="flex flex-col justify-between gap-5 rounded-3xl border border-border bg-surface/90 p-6 shadow-sm backdrop-blur-md"
                >
                  <div className="flex items-start gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={doc.image || "/placeholder-user.jpg"}
                      alt={doc.name}
                      className="size-16 shrink-0 rounded-full object-cover border border-border"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif text-xl text-foreground">{doc.name}</h3>
                          <p className="text-xs text-muted-foreground">{doc.qualification}</p>
                        </div>
                        <div className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold">
                          <Star className="size-3.5 fill-amber-400 text-amber-400" />
                          <span>{doc.rating}</span>
                          <span className="text-muted-foreground">({doc.reviews})</span>
                        </div>
                      </div>

                      <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                        <p className="flex items-center gap-2">
                          <Stethoscope className="size-3.5 shrink-0" />
                          <span>
                            {doc.specialty} • {doc.experience}
                          </span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Building2 className="size-3.5 shrink-0" />
                          <span>{doc.hospital}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="size-3.5 shrink-0" />
                          <span>{doc.location}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Clock className="size-3.5 shrink-0" />
                          <span>{doc.availability}</span>
                        </p>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {doc.languages.map((lang) => (
                          <Badge key={lang} variant="outline" className="rounded-full text-xs">
                            {lang}
                          </Badge>
                        ))}
                        {booked && (
                          <Badge className="rounded-full bg-emerald-600 text-white text-xs">
                            Booked: {booked.when}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Consultation Fee</p>
                      <p className="text-lg font-semibold text-foreground">{doc.consultationFee}</p>
                    </div>

                    <GlassButtonGroup aria-label={`Actions for ${doc.name}`} size="md" className="max-w-full flex-wrap">
                      <GlassButtonGroup
                        size="md"
                        className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      >
                        <GlassButtonGroupItem onClick={() => openBooking(doc)}>
                          <Calendar />
                          {booked ? "Reschedule" : "Book"}
                        </GlassButtonGroupItem>
                      </GlassButtonGroup>
                      <GlassDropdownMenu>
                        <GlassButtonGroup size="md">
                          <GlassButtonGroupItem asChild>
                            <a href={`tel:${doc.phone}`}>
                              <Phone />
                              Call
                            </a>
                          </GlassButtonGroupItem>
                          <GlassButtonGroupItem asChild>
                            <a href={doc.googleUrl} target="_blank" rel="noopener noreferrer">
                              <ExternalLink />
                              Maps
                            </a>
                          </GlassButtonGroupItem>
                          <GlassDropdownMenuTrigger asChild>
                            <GlassButtonGroupItem aria-label={`More options for ${doc.name}`}>
                              <MoreHorizontal />
                            </GlassButtonGroupItem>
                          </GlassDropdownMenuTrigger>
                        </GlassButtonGroup>
                        <GlassDropdownMenuContent align="end" className="dark:text-white">
                          <GlassDropdownMenuItem
                            onSelect={() => {
                              navigator.clipboard?.writeText(`${doc.name} — ${doc.hospital}, ${doc.location} (${doc.phone})`)
                              toast.success("Clinic details copied", { description: `${doc.hospital}, ${doc.location}` })
                            }}
                          >
                            <Copy />
                            Copy clinic details
                          </GlassDropdownMenuItem>
                          <GlassDropdownMenuItem onSelect={() => window.open(`tel:${doc.phone}`, "_self")}>
                            <Phone />
                            Call {doc.phone}
                          </GlassDropdownMenuItem>
                          <GlassDropdownMenuSeparator />
                          <GlassDropdownMenuItem onSelect={() => window.open(doc.googleUrl, "_blank", "noopener,noreferrer")}>
                            <MapPin />
                            Directions in Maps
                          </GlassDropdownMenuItem>
                          {booked && (
                            <>
                              <GlassDropdownMenuSeparator />
                              <GlassDropdownMenuItem
                                destructive
                                onSelect={() => cancelBooking(doc.id, doc.name)}
                              >
                                <X />
                                Cancel Appointment
                              </GlassDropdownMenuItem>
                            </>
                          )}
                        </GlassDropdownMenuContent>
                      </GlassDropdownMenu>
                    </GlassButtonGroup>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* Top Hospitals */}
        <section>
          <h2 className="mb-5 font-serif text-2xl tracking-tight text-foreground sm:text-3xl">Top Hospitals</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {directoryHospitals.map((h) => (
              <a
                key={h.name}
                href={h.googleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="press group overflow-hidden rounded-3xl border border-border bg-surface/90 shadow-sm transition-shadow hover:shadow-md"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={h.image || "/placeholder.svg"}
                  alt={`${h.name} in ${h.city}`}
                  className="h-40 w-full object-cover bg-muted"
                />
                <div className="p-4">
                  <p className="font-medium text-foreground group-hover:underline">{h.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{h.city}</p>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Emergency Quick Cards */}
        <section className="rounded-3xl border border-border bg-surface/85 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-2xl text-foreground">Emergency Medical Services</h2>
              <p className="text-sm text-muted-foreground">Direct helplines available 24/7 across India.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <GlassButton asChild pull={false} material="tinted" className="bg-rose-600 text-white" icon={<Phone />} iconPosition="start">
                <a href="tel:102">102 Ambulance</a>
              </GlassButton>
              <GlassButton asChild pull={false} material="tinted" className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" icon={<Phone />} iconPosition="start">
                <a href="tel:108">108 Emergency</a>
              </GlassButton>
              <GlassButton onClick={openEmergency}>More Helplines</GlassButton>
            </div>
          </div>
        </section>
      </main>

      {/* Appointment Booking GlassDialog featuring GlassDateReel + SlideToConfirm */}
      <GlassDialog open={Boolean(bookingDoctor)} onOpenChange={(open) => !open && setBookingDoctor(null)}>
        <GlassDialogContent className="w-[min(34rem,calc(100%-2rem))]">
          <GlassDialogTitle>
            Book with {bookingDoctor?.name}
          </GlassDialogTitle>
          <GlassDialogDescription>
            {bookingDoctor?.specialty} • {bookingDoctor?.hospital} ({bookingDoctor?.consultationFee})
          </GlassDialogDescription>

          <div className="flex min-h-0 max-h-[52vh] flex-col gap-4 overflow-y-auto px-1 py-1">
            <div ref={nameFieldRef} className="shrink-0">
              <Field invalid={nameError} className="relative">
                <FieldLabel className="mb-1.5 block text-sm font-medium text-foreground">
                  Patient Name
                </FieldLabel>
                <GlassInput
                  size="lg"
                  value={patientName}
                  onValueChange={(v) => {
                    setPatientName(v)
                    if (v.trim()) setNameError(false)
                  }}
                  placeholder="Enter patient full name"
                  className="w-full"
                />
                <div className="mt-1">
                  <GlassInputError match={nameError}>Patient name is required.</GlassInputError>
                </div>
              </Field>
            </div>

            <div className="grid shrink-0 items-start gap-3 sm:grid-cols-2">
              <Field className="relative">
                <FieldLabel className="mb-2 block text-sm font-medium text-foreground">
                  Phone Number
                </FieldLabel>
                <GlassInput
                  size="lg"
                  type="tel"
                  value={patientPhone}
                  onValueChange={setPatientPhone}
                  placeholder="+91 98..."
                  className="w-full"
                />
              </Field>
              <GlassSelect
                label="Visit Type"
                options={VISIT_MODES}
                value={visitMode}
                onValueChange={setVisitMode}
                className="w-full"
              />
            </div>

            <div className="shrink-0 rounded-2xl bg-current/5 p-3">
              <p className="mb-2 text-center text-xs font-semibold uppercase tracking-wider opacity-70">
                Select Appointment Date & Time
              </p>
              <div className="flex justify-center">
                <GlassDateReel
                  key={bookingDoctor?.id ?? "none"}
                  aria-label="Appointment date and time"
                  controller={reelController}
                  defaultValue={bookingInitialSlot}
                  minuteStep={15}
                  onValueChange={setSelectedSlotIso}
                />
              </div>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-neutral-200 text-neutral-900 hover:bg-neutral-300 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-700"
                  onClick={() => applyPresetSlot(0, 17)}
                >
                  Today 5 PM
                </GlassButton>
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-neutral-200 text-neutral-900 hover:bg-neutral-300 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-700"
                  onClick={() => applyPresetSlot(1, 10)}
                >
                  Tomorrow 10 AM
                </GlassButton>
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-neutral-200 text-neutral-900 hover:bg-neutral-300 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-700"
                  onClick={() => applyPresetSlot(2, 11)}
                >
                  In 2 Days 11 AM
                </GlassButton>
              </div>
            </div>
          </div>

          <GlassSlideToConfirm
            size="md"
            className="shrink-0"
            fillClassName="bg-[#0a6cff] text-white"
            pendingLabel="Booking slot"
            successLabel="Confirmed"
            errorLabel="Enter patient name"
            onConfirm={confirmBooking}
          >
            Slide to confirm booking
          </GlassSlideToConfirm>

          <GlassDialogFooter>
            <GlassDialogClose>Cancel</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <SiteFooter />
    </div>
  )
}
