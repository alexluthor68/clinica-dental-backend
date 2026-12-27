import { useState } from 'react'
import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { DemoBanner } from './components/DemoBanner'
import { ServicesSection } from './components/ServicesSection'
import { PricingSection } from './components/PricingSection'
import { BookingForm } from './components/BookingForm'
import { DemoSimulatorDrawer } from './components/DemoSimulatorDrawer'
import { Footer } from './components/Footer'
import { getActiveConfig, isDemoMode, isWebhookConfigured } from './config/clinicConfig'

export default function App() {
  const config = getActiveConfig()
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoMode(config))
  const [simulatorOpen, setSimulatorOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  function applyTheme() {
    const root = document.documentElement
    root.style.setProperty('--color-primary', config.theme.primaryColor)
    root.style.setProperty('--color-secondary', config.theme.secondaryColor)
    root.style.setProperty('--color-accent', config.theme.accentColor)
  }
  applyTheme()

  function onSelectPlan(planName: string) {
    setSelectedPlan(planName)
    document.getElementById('agendar')?.scrollIntoView({ behavior: 'smooth' })
  }

  function onBooked() {
    setRefreshKey((k) => k + 1)
  }

  return (
    <div className="min-h-screen">
      <div className={simulatorOpen ? 'lg:pr-[380px] transition-[padding] duration-200' : 'transition-[padding] duration-200'}>
        <Navbar demoMode={demoMode} />
        <DemoBanner
          demoMode={demoMode}
          webhookConfigured={isWebhookConfigured(config)}
          onToggleDemo={setDemoMode}
          onOpenSimulator={() => setSimulatorOpen(true)}
        />
        <main>
          <Hero onOpenSimulator={() => setSimulatorOpen(true)} />
          <ServicesSection />
          <PricingSection onSelectPlan={onSelectPlan} />
          <BookingForm
            demoMode={demoMode}
            selectedPlan={selectedPlan}
            refreshKey={refreshKey}
            onOpenSimulator={() => setSimulatorOpen(true)}
            onBooked={onBooked}
          />
        </main>
        <Footer />
      </div>
      <DemoSimulatorDrawer
        open={simulatorOpen}
        demoMode={demoMode}
        onClose={() => setSimulatorOpen(false)}
        onBooked={onBooked}
      />
    </div>
  )
}
