import { Navbar } from '@/components/Navbar'
import { MobileNav } from '@/components/MobileNav'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-background relative">
      <Navbar />
      <main className="pb-20 md:pb-6">{children}</main>
      <MobileNav />
    </div>
  )
}
