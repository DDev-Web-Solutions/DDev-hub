import {
  ExternalLink,
  Mail,
  Globe,
  Code2,
  ShieldAlert,
  FileText,
  Sparkles,
  Wrench,
  KeyRound,
} from "lucide-react";

const RESOURCE_LINKS = [
  {
    title: "APTA by DDev",
    description: "AI-powered mock interview platform and placement prep workspace.",
    href: "https://apta.ddev.codes",
    icon: Sparkles,
    label: "apta.ddev.codes",
  },
  {
    title: "DDev Web Solutions",
    description: "Official public website and brand presence.",
    href: "https://ddev.codes",
    icon: Globe,
    label: "ddev.codes",
  },
  {
    title: "GitHub Organization",
    description: "Repositories for DDev Hub, APTA, and internal tools.",
    href: "https://github.com/DDev-Web-Solutions",
    icon: Code2,
    label: "github.com/DDev-Web-Solutions",
  },
  {
    title: "Docs & Drive",
    description: "PRDs, roadmaps, onboarding agreements, and meeting notes.",
    href: "https://drive.google.com/drive/folders/1pUdQZ2ZPLJXA0pcYI4Wronnb4deqZFjJ?usp=drive_link",
    icon: FileText,
    label: "Open internal docs",
    internal: false,
  },
];

export default function LinksAndSupportPage() {
  return (
    <div className="space-y-6">
      {/* Quick Links */}
      <section className="space-y-3">
        <h2 className="readout">Important Links</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {RESOURCE_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.title}
                href={item.href}
                target={item.internal ? undefined : "_blank"}
                rel={item.internal ? undefined : "noopener noreferrer"}
                className="panel p-5 flex items-start justify-between gap-4 hover:border-volt transition group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-raised border border-line text-volt shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-chalk group-hover:text-volt transition">
                      {item.title}
                    </p>
                    <p className="text-xs text-mute">{item.description}</p>
                    <p className="text-[11px] font-mono text-chalk/70 truncate">
                      {item.label}
                    </p>
                  </div>
                </div>
                {!item.internal && (
                  <ExternalLink className="w-4 h-4 text-mute group-hover:text-volt shrink-0 mt-0.5 transition" />
                )}
              </a>
            );
          })}
        </div>
      </section>

      {/* Support */}
      <section className="panel p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-medium text-chalk">Support & Help</h2>
          <p className="text-sm text-mute">
            Reach out to the right contact based on the type and urgency of your issue.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Account & Unauthorized Access */}
          <div className="p-4 rounded-lg bg-raised border border-line space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-chalk text-sm font-medium">
                  <KeyRound className="w-4 h-4 text-alert" />
                  Password & Access
                </div>
                <span className="readout px-2 py-0.5 rounded bg-alert/10 text-alert text-[10px]">
                  Urgent
                </span>
              </div>
              <p className="text-xs text-mute">
                For unexpected password-change alerts, password issues, or suspected unauthorized access.
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <a
                href="mailto:admin@ddev.codes?subject=%5BURGENT%5D%20DDev%20Hub%20Password%20%2F%20Access%20Issue"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-volt hover:underline"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                admin@ddev.codes
              </a>
            </div>
          </div>

          {/* Level 1 Support */}
          <div className="p-4 rounded-lg bg-raised border border-line space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-chalk text-sm font-medium">
                  <ShieldAlert className="w-4 h-4 text-alert" />
                  Level 1 — Security & Tech
                </div>
                <span className="readout px-2 py-0.5 rounded bg-alert/10 text-alert text-[10px]">
                  Serious
                </span>
              </div>
              <p className="text-xs text-mute">
                For serious security or critical technical issues, contact <span className="text-chalk font-medium">Prakash Behuria</span>.
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <a
                href="mailto:prakashbehuria.ddev@gmail.com?subject=%5BL1%20Support%5D%20DDev%20Hub%20Security%20%2F%20Tech%20Issue"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-volt hover:underline"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                prakashbehuria.ddev@gmail.com
              </a>
              <a
                href="mailto:prakashbehuria@ddev.codes?subject=%5BL1%20Support%5D%20DDev%20Hub%20Security%20%2F%20Tech%20Issue"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-volt hover:underline"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                prakashbehuria@ddev.codes
              </a>
            </div>
          </div>

          {/* Level 2 Support */}
          <div className="p-4 rounded-lg bg-raised border border-line space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-chalk text-sm font-medium">
                  <Wrench className="w-4 h-4 text-volt" />
                  Level 2 — Ops & Portal
                </div>
                <span className="readout px-2 py-0.5 rounded bg-volt-wash text-volt-ink text-[10px]">
                  General
                </span>
              </div>
              <p className="text-xs text-mute">
                For operations, onboarding, role access, or portal issues, contact <span className="text-chalk font-medium">Sohenna Choudhury</span>.
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <a
                href="mailto:sohennachoudhury.ddev@gmail.com?subject=%5BL2%20Support%5D%20DDev%20Hub%20Operations%20%2F%20Portal%20Issue"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-volt hover:underline"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                sohennachoudhury.ddev@gmail.com
              </a>
              <a
                href="mailto:sohennachoudhury@ddev.codes?subject=%5BL2%20Support%5D%20DDev%20Hub%20Operations%20%2F%20Portal%20Issue"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-volt hover:underline"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                sohennachoudhury@ddev.codes
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}