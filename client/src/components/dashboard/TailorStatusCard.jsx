import { motion } from "framer-motion";
import { Clock3, Scissors } from "lucide-react";

// Shown to tailor accounts in place of the customer workspace.
export default function TailorStatusCard({ approvalStatus }) {
  const isPending = approvalStatus === "pending";
  const Icon = isPending ? Clock3 : Scissors;

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="mt-8 rounded-luxe border border-line bg-white p-8 shadow-soft"
    >
      <div className="flex items-start gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-champagne">
          <Icon size={18} className="text-champagne" />
        </span>
        <div>
          <h2 className="font-serif text-2xl text-espresso">
            {isPending ? "Application under review" : "Tailor workspace"}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
            {isPending
              ? "Your tailor account is awaiting admin approval. You will be able to access your workspace once it is approved."
              : "Your tailor workspace will open here in a future update."}
          </p>
        </div>
      </div>
    </motion.section>
  );
}
