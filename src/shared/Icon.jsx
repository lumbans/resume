import { Activity, Award, Briefcase, Cloud, Code, DollarSign, FileText, GitBranch, Globe, GraduationCap, Lock, Monitor, Network, Rocket, Server, Settings, Shield, ShieldCheck, Timer, TrendingDown, TrendingUp, Trophy, Users, Wallet } from 'lucide-react';

const MAP = { Activity, Award, Briefcase, Cloud, Code, DollarSign, FileText, GitBranch, Globe, GraduationCap, Lock, Monitor, Network, Rocket, Server, Settings, Shield, ShieldCheck, Timer, TrendingDown, TrendingUp, Trophy, Users, Wallet };

export default function Icon({ name, ...props }) {
  const C = MAP[name] || Shield;
  return <C aria-hidden="true" {...props} />;
}
