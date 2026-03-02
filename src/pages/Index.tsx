import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShoppingBag, Ticket, Image, Star, Mail } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { usePageTitle } from "@/hooks/usePageTitle";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.15, duration: 0.5, ease: "easeOut" as const },
  }),
};

const testimonials = [
  { name: "Sarah M.", text: "The quality of their clothing is unmatched. Every piece feels premium and the designs are so unique.", rating: 5 },
  { name: "James K.", text: "Attended their last event and it was incredible. Great music, great people, great fashion.", rating: 5 },
  { name: "Amina W.", text: "Finally a brand that celebrates African creativity with a global perspective. I'm a customer for life.", rating: 5 },
  { name: "David O.", text: "Fast delivery, amazing packaging, and the t-shirt fits perfectly. Highly recommend!", rating: 4 },
];

const Index = () => {
  const [email, setEmail] = useState("");
  const { toast } = useToast();
  usePageTitle("");

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    toast({ title: "You're in! 🎉", description: "Thanks for subscribing to our newsletter." });
    setEmail("");
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-foreground text-primary-foreground">
        <div className="absolute inset-0 bg-gradient-to-br from-foreground via-foreground/95 to-primary/20" />
        <div className="container relative z-10 py-24 md:py-36 lg:py-44">
          <motion.div initial="hidden" animate="visible" className="mx-auto max-w-3xl text-center">
            <motion.p custom={0} variants={fadeUp} className="mb-4 text-sm font-medium uppercase tracking-[0.3em] text-primary">
              Premium Clothing & Lifestyle
            </motion.p>
            <motion.h1 custom={1} variants={fadeUp} className="font-display text-5xl font-bold leading-tight md:text-7xl lg:text-8xl">
              ANTAGONIST<br />
              <span className="italic text-primary">AGAINST THE NARRATIVE</span>
            </motion.h1>
            <motion.p custom={2} variants={fadeUp} className="mx-auto mt-6 max-w-xl text-lg text-primary-foreground/70">
              Discover curated fashion, unforgettable events, and creative inspiration — all in one place.
            </motion.p>
            <motion.div custom={3} variants={fadeUp} className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link to="/shop">
                <Button size="lg" className="gap-2 text-base">Explore Shop <ArrowRight className="h-4 w-4" /></Button>
              </Link>
              <Link to="/about">
                <Button size="lg" variant="outline" className="gap-2 text-base border-primary-foreground/30 text-primary-foreground hover:bg-primary-foreground/10">
                  Our Story
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 md:py-28">
        <div className="container">
          <div className="mb-16 text-center">
            <h2 className="font-display text-3xl font-bold md:text-4xl">What We Offer</h2>
            <p className="mx-auto mt-4 max-w-lg text-muted-foreground">
              From fashion to events to art — explore everything ANTAGONIST has to offer.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: ShoppingBag, title: "Clothing Store", description: "Curated collections of premium fashion for men and women. Find your perfect fit.", link: "/shop", label: "Browse Shop" },
              { icon: Ticket, title: "Event Tickets", description: "Get tickets to exclusive events, concerts, and gatherings. Don't miss out.", link: "/tickets", label: "View Events" },
              { icon: Image, title: "Gallery", description: "Visual storytelling through our curated photography and video collections.", link: "/gallery", label: "View Gallery" },
            ].map((feature, i) => (
              <motion.div key={feature.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1, duration: 0.5 }}>
                <Link to={feature.link} className="group flex flex-col items-start rounded-xl border border-border bg-card p-8 transition-all hover:border-primary/30 hover:shadow-lg">
                  <div className="mb-5 rounded-lg bg-primary/10 p-3">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="mb-2 text-xl font-semibold font-display">{feature.title}</h3>
                  <p className="mb-6 flex-1 text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
                  <span className="flex items-center gap-2 text-sm font-medium text-primary group-hover:gap-3 transition-all">
                    {feature.label} <ArrowRight className="h-4 w-4" />
                  </span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-card py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="font-display text-3xl font-bold md:text-4xl">What Our Customers Say</h2>
            <p className="mx-auto mt-4 max-w-lg text-muted-foreground">Real feedback from our growing community.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {testimonials.map((t, i) => (
              <motion.div key={t.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08, duration: 0.5 }}
                className="rounded-xl border border-border bg-background p-6"
              >
                <div className="mb-3 flex gap-0.5">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="h-4 w-4 fill-primary text-primary" />
                  ))}
                </div>
                <p className="mb-4 text-sm text-muted-foreground leading-relaxed">"{t.text}"</p>
                <p className="text-sm font-semibold">— {t.name}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="py-20">
        <div className="container">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="mx-auto max-w-2xl rounded-2xl bg-foreground p-10 text-center text-primary-foreground md:p-14"
          >
            <Mail className="mx-auto mb-4 h-10 w-10 text-primary" />
            <h2 className="font-display text-3xl font-bold">Stay in the Loop</h2>
            <p className="mx-auto mt-3 max-w-md text-primary-foreground/70">
              Get early access to new drops, events, and exclusive content. No spam, ever.
            </p>
            <form onSubmit={handleNewsletter} className="mx-auto mt-8 flex max-w-md flex-col gap-3 sm:flex-row">
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="flex-1 rounded-lg bg-primary-foreground/10 px-4 py-3 text-sm text-primary-foreground placeholder:text-primary-foreground/40 outline-none ring-1 ring-primary-foreground/20 focus:ring-primary transition-colors"
              />
              <Button type="submit" size="lg">Subscribe</Button>
            </form>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Index;
