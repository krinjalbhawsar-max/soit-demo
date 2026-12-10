import Link from "next/link";
import { Mail, ArrowRight, HelpCircle } from "lucide-react";
import { siteContact } from "@lib/siteContact";

const supportEmail = siteContact.supportEmail;

type FallbackCardProps = {
  reason?: string;
};

export default function FallbackCard({ reason }: FallbackCardProps) {
  return (
    <div className="
      max-w-76 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm
    ">
      <div className="flex items-start gap-2.5">
        <div className="
          bg-primary/10 text-primary mt-0.5 flex size-7 shrink-0 items-center
          justify-center rounded-full
        ">
          <HelpCircle className="size-4" aria-hidden="true" />
        </div>
        <div>
          <h3 className="font-poppins text-sm font-semibold text-slate-900">
            Could not verify from SOIT records
          </h3>
          <p className="mt-1 text-xs/relaxed text-slate-600">
            {reason?.trim()
              ? reason
              : "This detail isn't available in our verified SOIT RGPV knowledge base yet."}
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-2">
        <Link
          href="/contact"
          className="
            bg-primary
            hover:bg-primary-light
            focus-visible:ring-primary/40
            inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs
            font-semibold text-white transition-colors
            focus-visible:ring-2 focus-visible:outline-none
          "
        >
          Contact Institute
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>

        <Link
          href="/faq"
          className="
            focus-visible:ring-primary/30
            inline-flex items-center rounded-xl border border-slate-200
            bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700
            transition-colors
            hover:bg-slate-100
            focus-visible:ring-2 focus-visible:outline-none
          "
        >
          Browse FAQs
        </Link>
      </div>

      {supportEmail ? (
        <div className="
          mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5
          text-xs text-slate-500
        ">
          <Mail className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <a
            href={`mailto:${supportEmail}`}
            className="
              text-primary decoration-primary/30
              hover:text-primary-light
              truncate font-medium underline underline-offset-4
              transition-colors
            "
          >
            {supportEmail}
          </a>
        </div>
      ) : null}
    </div>
  );
}
