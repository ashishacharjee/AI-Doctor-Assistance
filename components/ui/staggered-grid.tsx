'use client'
import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { cn } from '@/lib/utils'
import { FaGithub, FaLinkedin, FaTwitter, FaEnvelope } from 'react-icons/fa'

gsap.registerPlugin(ScrollTrigger)

export interface StaggeredGridProps {
    className?: string
    showFooter?: boolean
}

const apps = [
    { icon: FaEnvelope, label: "Email", href: "mailto:ashish.acharjee@example.com", subtitle: "Email Me" },
    { icon: FaLinkedin, label: "LinkedIn", href: "https://www.linkedin.com/in/ashish-chandra-acharjee/", subtitle: "Connect on" },
    { icon: FaGithub, label: "GitHub", href: "https://github.com/ashishacharjee", subtitle: "View Repos" },
    { icon: FaTwitter, label: "Twitter", href: "https://twitter.com/ashishacharjee", subtitle: "Follow on" },
]

export function StaggeredGrid({ className, showFooter = true }: StaggeredGridProps) {
    const [isLoaded, setIsLoaded] = useState(false)
    const gridRef = useRef<HTMLDivElement>(null)
    useEffect(() => {
        setIsLoaded(true)
    }, [])

    useEffect(() => {
        if (!isLoaded) return

        // Animate the grid cards on scroll
        if (gridRef.current) {
            const items = gridRef.current.querySelectorAll('.grid__item')
            gsap.timeline({
                scrollTrigger: {
                    trigger: gridRef.current,
                    start: 'top bottom',
                    end: 'bottom bottom',
                    scrub: 1,
                },
            }).from(items, {
                yPercent: 150,
                autoAlpha: 0,
                stagger: 0.1,
                ease: 'sine.out',
            })
        }
    }, [isLoaded])

    return (
        <div className={cn('relative overflow-hidden w-full', className)}>
            {/* Developer Text — static */}
            <section className="grid place-items-center w-full relative pt-20 pb-8">
                <div className="max-w-3xl mx-auto space-y-6 text-center px-4">
                    <div className="inline-flex items-center bg-muted px-4 py-2 rounded-full border border-border">
                        <span className="text-sm font-medium text-foreground flex">
                            Developed by
                        </span>
                    </div>

                    <h2 className="text-[32px] md:text-[56px] font-normal font-serif text-foreground leading-tight tracking-tight flex flex-wrap justify-center">
                        Ashish Chandra Acharjee
                    </h2>

                    <p className="text-[17px] md:text-[20px] text-muted-foreground leading-relaxed italic flex flex-wrap justify-center">
                        &ldquo;Empowering better health decisions through accessible, intelligent AI guidance—available whenever you need it.&rdquo;
                    </p>
                </div>
            </section>

            {/* 4 Social Link Cards */}
            <section className="grid place-items-center w-full relative pb-12">
                <div
                    ref={gridRef}
                    className="w-full max-w-[1200px] px-4 grid gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-4"
                >
                    {apps.map((app, i) => {
                        const Icon = app.icon
                        return (
                            <figure
                                key={app.label}
                                data-col={i}
                                className="grid__item m-0 relative z-10 h-[160px] sm:h-[200px]"
                            >
                                <a
                                    href={app.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`${app.label} (${app.subtitle})`}
                                    className="group relative flex h-full w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100 shadow-sm outline-none transition-all duration-500 ease-out hover:scale-105 hover:border-transparent hover:shadow-xl focus-visible:scale-105 focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-ring focus-visible:shadow-xl dark:border-zinc-800 dark:bg-zinc-950"
                                >
                                    {/* Hover / Focus overlay */}
                                    <div className="absolute inset-0 z-0 rounded-xl bg-gradient-to-b from-black/40 via-black/80 to-black opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100" />

                                    {/* Content */}
                                    <div className="relative z-10 flex flex-col items-center justify-center gap-3">
                                        <Icon className="h-8 w-8 text-zinc-700 transition-all duration-300 group-hover:scale-110 group-hover:text-white group-focus-visible:scale-110 group-focus-visible:text-white dark:text-zinc-400" />

                                        <div className="text-center transition-all duration-300 group-hover:-translate-y-0.5 group-focus-visible:-translate-y-0.5">
                                            <span className="mb-0.5 block text-[10px] font-medium uppercase tracking-wider text-zinc-600 transition-colors duration-300 group-hover:text-white/90 group-focus-visible:text-white/90 dark:text-zinc-400">
                                                {app.subtitle}
                                            </span>
                                            <span className="block text-sm font-bold tracking-tight text-zinc-900 transition-colors duration-300 group-hover:text-white group-focus-visible:text-white dark:text-zinc-100">
                                                {app.label}
                                            </span>
                                        </div>
                                    </div>
                                </a>
                            </figure>
                        )
                    })}
                </div>
            </section>

            {/* Footer credits */}
            {showFooter && (
                <footer className="w-full px-4 sm:px-8 py-6 flex flex-col sm:flex-row gap-2 justify-center sm:justify-between items-center text-neutral-500 dark:text-neutral-400 text-xs tracking-wider">
                    <a
                        href="https://github.com/ashishacharjee"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:opacity-60 transition-opacity"
                    >
                        @ashishacharjee
                    </a>
                    <Link href="/" className="hover:opacity-60 transition-opacity">
                        AI Doctor Assistance
                    </Link>
                </footer>
            )}
        </div>
    )
}

export default StaggeredGrid
