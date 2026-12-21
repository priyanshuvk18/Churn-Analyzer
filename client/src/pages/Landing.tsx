import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, ShieldCheck, Zap, BarChart3, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15
    }
  }
};

const item = {
  hidden: { y: 30, opacity: 0 },
  show: { y: 0, opacity: 1, transition: { duration: 0.6, ease: "easeOut" as const } }
} as const;

export default function Landing() {
  return (
    <div className="min-h-screen bg-background selection:bg-primary/20">
      {/* Header */}
      <motion.header
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.5 }}
        className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b border-border/40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="text-2xl font-black bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent tracking-tighter">
            CHURNGUARD
          </div>
          <nav className="hidden md:flex gap-10 text-sm font-semibold text-muted-foreground">
            <a href="#features" className="hover:text-primary transition-colors cursor-pointer">Features</a>
            <a href="#how-it-works" className="hover:text-primary transition-colors cursor-pointer">How it Works</a>
            <a href="#pricing" className="hover:text-primary transition-colors cursor-pointer">Pricing</a>
          </nav>
          <div className="flex gap-4">
            <Link href="/auth">
              <Button size="sm" className="font-bold px-6 border-none shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95">
                Login
              </Button>
            </Link>
          </div>
        </div>
      </motion.header>

      {/* Hero */}
      <section className="pt-40 pb-32 px-4 overflow-hidden">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="space-y-10"
          >
            <motion.div variants={item} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-widest ring-1 ring-primary/20">
              <span className="flex h-2 w-2 rounded-full bg-primary animate-pulse"></span>
              NEW: XGBoost Support Enabled
            </motion.div>
            <motion.h1 variants={item} className="text-6xl md:text-7xl font-black leading-[1.1] tracking-tight text-foreground">
              Predict Churn <br />
              <span className="text-primary italic">Before</span> <br />
              It Happens
            </motion.h1>
            <motion.p variants={item} className="text-xl text-muted-foreground leading-relaxed max-w-lg font-medium">
              Stop losing revenue to silent departures. Our AI identifies at-risk accounts with 94.2% accuracy.
            </motion.p>
            <motion.div variants={item} className="flex flex-col sm:flex-row gap-5">
              <Link href="/auth">
                <Button size="lg" className="text-lg px-10 h-16 font-bold shadow-2xl shadow-primary/30 transition-all hover:scale-105 active:scale-95">
                  Start Analyzing Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </motion.div>
            <motion.div variants={item} className="flex items-center gap-8 text-sm text-muted-foreground/80 font-semibold uppercase tracking-wider">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500" /> Enterprise Grade
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-500" /> Real-time Data
              </div>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.8, rotate: 5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1, delay: 0.2, ease: "easeOut" }}
            className="relative"
          >
            <div className="absolute -inset-4 bg-gradient-to-tr from-primary/30 via-blue-500/10 to-transparent rounded-[3rem] blur-3xl opacity-30 animate-pulse"></div>
            <img
              src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80"
              alt="Dashboard Preview"
              className="relative rounded-[2rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.3)] border border-white/20 transform hover:scale-[1.02] transition-transform duration-500"
            />
            {/* Floating UI Elements */}
            <motion.div
              animate={{ y: [0, -20, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-10 -right-10 p-6 bg-white rounded-2xl shadow-2xl hidden md:block border border-border/50"
            >
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-muted-foreground uppercase">High Risk Detection</span>
                <span className="text-2xl font-black text-red-600">92%</span>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-32 bg-secondary/20 border-y border-border/40">
        <div className="max-w-7xl mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center max-w-3xl mx-auto mb-20"
          >
            <h2 className="text-4xl font-black tracking-tight mb-6 sm:text-5xl">Engineered for Retention</h2>
            <p className="text-muted-foreground text-xl font-medium leading-relaxed">
              Professional-grade tools to safeguard your MRR and build long-term customer loyalty.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {[
              {
                icon: Zap,
                title: "Predictive Scoring",
                desc: "Every customer gets a live churn score updated every 24 hours based on behavior.",
                color: "blue"
              },
              {
                icon: ShieldCheck,
                title: "Smart Interventions",
                desc: "Automated playbooks for high-risk cohorts before they even consider leaving.",
                color: "indigo"
              },
              {
                icon: BarChart3,
                title: "Cohort Analysis",
                desc: "Deep-dive visualization of your user lifecycle and primary friction points.",
                color: "cyan"
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -10 }}
                className="bg-background/50 backdrop-blur-sm p-10 rounded-[2.5rem] border border-border/50 shadow-xl shadow-black/5 hover:shadow-primary/5 transition-all duration-300"
              >
                <div className={`w-14 h-14 rounded-2xl bg-${feature.color}-500/10 flex items-center justify-center text-${feature.color}-600 mb-8`}>
                  <feature.icon className="w-7 h-7" />
                </div>
                <h3 className="text-2xl font-bold mb-4 tracking-tight">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed font-medium">
                  {feature.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <footer className="py-20 border-t border-border/40">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <div className="text-xl font-black mb-8 opacity-50 tracking-tighter uppercase">CHURNGUARD</div>
          <p className="text-muted-foreground text-sm font-semibold tracking-wide">
            &copy; {new Date().getFullYear()} CHURNGUARD INC. BUILT FOR SCALE.
          </p>
        </div>
      </footer>
    </div>
  );
}
