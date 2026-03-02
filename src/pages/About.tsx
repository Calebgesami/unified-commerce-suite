import { motion } from "framer-motion";
import { Heart, Users, Globe, Sparkles } from "lucide-react";
import { usePageTitle } from "@/hooks/usePageTitle";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.12, duration: 0.5, ease: "easeOut" as const },
  }),
};

const values = [
  {
    icon: Heart,
    title: "Passion",
    description: "Every piece we create is born from genuine love for fashion and culture.",
  },
  {
    icon: Users,
    title: "Community",
    description: "We build connections through fashion, events, and shared creative experiences.",
  },
  {
    icon: Globe,
    title: "Global Reach",
    description: "Rooted in Nairobi, inspired by the world. We bring African creativity to the global stage.",
  },
  {
    icon: Sparkles,
    title: "Quality",
    description: "Premium materials, thoughtful design, and attention to every detail.",
  },
];

const About = () => {
  usePageTitle("About Us");
  return (
    <div>
      {/* Hero */}
      <section className="bg-foreground text-primary-foreground py-20 md:py-28">
        <div className="container">
          <motion.div
            initial="hidden"
            animate="visible"
            className="mx-auto max-w-3xl text-center"
          >
            <motion.p custom={0} variants={fadeUp} className="mb-4 text-sm font-medium uppercase tracking-[0.3em] text-primary">
              Our Story
            </motion.p>
            <motion.h1 custom={1} variants={fadeUp} className="font-display text-4xl font-bold md:text-6xl">
              More Than Just Fashion
            </motion.h1>
            <motion.p custom={2} variants={fadeUp} className="mt-6 text-lg text-primary-foreground/70 leading-relaxed">
              ANTAGONIST is a premium lifestyle brand born in Nairobi. We blend African creativity
              with global sensibilities to create clothing, events, and cultural experiences
              that inspire and empower.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-20">
        <div className="container">
          <div className="mx-auto max-w-3xl text-center">
            <h2 className="font-display text-3xl font-bold md:text-4xl">Our Mission</h2>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              To celebrate African creativity and craftsmanship through premium fashion,
              curated events, and vibrant artistic expression. We believe in quality over
              quantity, community over competition, and style that tells a story.
            </p>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="bg-card py-20">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="font-display text-3xl font-bold md:text-4xl">Our Values</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value, i) => (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="rounded-xl border border-border bg-background p-6 text-center"
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <value.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 font-display text-lg font-semibold">{value.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{value.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-20">
        <div className="container">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="font-display text-3xl font-bold md:text-4xl">Get in Touch</h2>
            <p className="mt-4 text-muted-foreground">
              Have questions or want to collaborate? We'd love to hear from you.
            </p>
            <div className="mt-8 space-y-3 text-muted-foreground">
              <p>📧 hello@mavazi.com</p>
              <p>📞 +254 700 000 000</p>
              <p>📍 Nairobi, Kenya</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
