import { Hero } from "@/components/home/Hero";
import { Journey } from "@/components/home/Journey";
import { CallToAction, HowItWorks, ServicesSection, ShippingSection, Testimonials, WhySwift } from "@/components/home/Sections";

export default function HomePage() {
  return (
    <>
      <Hero />
      <ShippingSection />
      <HowItWorks />
      <ServicesSection />
      <WhySwift />
      <Journey />
      <Testimonials />
      <CallToAction />
    </>
  );
}
