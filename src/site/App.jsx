import Header from './sections/Header.jsx';
import Hero from './sections/Hero.jsx';
import Metrics from './sections/Metrics.jsx';
import Experience from './sections/Experience.jsx';
import Projects from './sections/Projects.jsx';
import Research from './sections/Research.jsx';
import Skills from './sections/Skills.jsx';
import Certifications from './sections/Certifications.jsx';
import Insights from './sections/Insights.jsx';
import Recommendations from './sections/Recommendations.jsx';
import Contact from './sections/Contact.jsx';
import Footer from './sections/Footer.jsx';

const ORDER = ['metrics', 'experience', 'projects', 'research', 'skills', 'certifications', 'insights', 'recommendations', 'contact'];

export default function App({ content: c }) {
  const visible = Object.fromEntries(ORDER.map((id) => [id, c[id].visible]));
  const about = { id: 'hero', label: c.hero.navLabel };
  const entry = (id) => ({ id, label: c[id].navLabel });
  const nav = [about, ...ORDER.filter((id) => visible[id] && c[id].showInNav).map(entry)];
  const links = [about, ...ORDER.filter((id) => visible[id] && id !== 'metrics').map(entry)];
  return (
    <div className="min-h-screen bg-platinum dark:bg-navy">
      <Header profile={c.profile} nav={nav} />
      <main>
        <Hero data={c.hero} profile={c.profile} visible={visible} />
        {visible.metrics && <Metrics data={c.metrics} />}
        {visible.experience && <Experience data={c.experience} showContact={visible.contact} />}
        {visible.projects && <Projects data={c.projects} />}
        {visible.research && <Research data={c.research} />}
        {visible.skills && <Skills data={c.skills} />}
        {visible.certifications && <Certifications data={c.certifications} />}
        {visible.insights && <Insights data={c.insights} showContact={visible.contact} />}
        {visible.recommendations && <Recommendations data={c.recommendations} linkedin={c.profile.linkedin} />}
        {visible.contact && <Contact data={c.contact} profile={c.profile} />}
      </main>
      <Footer data={c.footer} profile={c.profile} links={links} />
    </div>
  );
}
