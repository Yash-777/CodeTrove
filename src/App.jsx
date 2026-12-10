/**
 * src/App.jsx
 * ------------------------------------------------------------------
 * Main app router using HashRouter for GitHub Pages compatibility.
 * HashRouter uses URL hashes (#/route) instead of history API,
 * making it compatible with static GitHub Pages hosting.
 */

import { HashRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './layout/AppLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import CategoryPage from './pages/content/CategoryPage.jsx';
import TopicPage from './pages/content/TopicPage.jsx';
import NavigationPage from './pages/content/NavigationPage.jsx';
import PracticePage from './pages/learn/PracticePage.jsx';
import NewTopicPage from './pages/admin/NewTopicPage.jsx';
import DraftsPage from './pages/admin/DraftsPage.jsx';
import UsersPage from './pages/admin/UsersPage.jsx';
import CompilerPage from './pages/build/CompilerPage.jsx';
import ToolsPage from './pages/build/ToolsPage.jsx';
import JwtToolPage from './pages/build/JwtToolPage.jsx';
import CharacterCounterPage from './pages/build/CharacterCounterPage.jsx';
import StringUtilitiesPage from './pages/build/StringUtilitiesPage.jsx';
import RegexMatchPage from './pages/build/RegexMatchPage.jsx';
import TextComparePage from './pages/build/TextComparePage.jsx';
import CompareOnlinePage from './pages/build/CompareOnlinePage.jsx';
import CryptographyToolsPage from './pages/build/CryptographyToolsPage.jsx';
import UrlEncodeDecodePage from './pages/build/UrlEncodeDecodePage.jsx';
import PomFormatterPage from './pages/build/PomFormatterPage.jsx';
import PropertiesYamlConverterPage from './pages/build/PropertiesYamlConverterPage.jsx';
import UnixTimestampConverterPage from './pages/build/UnixTimestampConverterPage.jsx';
import WorldClockPage from './pages/build/WorldClockPage.jsx';
import HtmlXmlJsonToolPage from './pages/build/HtmlXmlJsonToolPage.jsx';
import HttpStatusCodesPage from './pages/build/HttpStatusCodesPage.jsx';
import WebPlaygroundPage from './pages/build/WebPlaygroundPage.jsx';
import ApiRequestPlaygroundPage from './pages/build/ApiRequestPlaygroundPage.jsx';
import JsonToGraphqlPage from './pages/build/JsonToGraphqlPage.jsx';
import DocumentConverterPage from './pages/build/DocumentConverterPage.jsx';
import DocumentComparePage from './pages/build/DocumentComparePage.jsx';
import CompressionToolPage from './pages/build/CompressionToolPage.jsx';
import JsonCrackPage from './pages/build/JsonCrackPage.jsx';
import MarkdownEditorPage from './pages/build/MarkdownEditorPage.jsx';
import JavaDecompilerPage from './pages/build/JavaDecompilerPage.jsx';
import JavaJsonConverterPage from './pages/build/JavaJsonConverterPage.jsx';
import NetworkToolsPage from './pages/build/NetworkToolsPage.jsx';
import ProtocolExplorerPage from './pages/build/ProtocolExplorerPage.jsx';
import KafkaSimulatorPage from './pages/build/KafkaSimulatorPage.jsx';
import MessageQueueSimulatorPage from './pages/build/MessageQueueSimulatorPage.jsx';
import SagaSimulatorPage from './pages/build/SagaSimulatorPage.jsx';
import ProjectsPage from './pages/build/ProjectsPage.jsx';
import ProfilePage from './pages/store/ProfilePage.jsx';
import ResumePage from './pages/store/ResumePage.jsx';
import CertificatesPage from './pages/store/CertificatesPage.jsx';
import CareerPage from './pages/store/CareerPage.jsx';
import Preferences from './pages/Preferences.jsx';
import SignUpPage from './pages/auth/SignUpPage.jsx';
import SignInPage from './pages/auth/SignInPage.jsx';
import NotFound from './pages/NotFound.jsx';
import RequireRole from './components/RequireRole.jsx';

const ANY_LOGGED_IN = ['admin', 'editor', 'viewer'];

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/content/:categoryKey" element={<CategoryPage />} />
          <Route path="/content/:categoryKey/:topicSlug" element={<TopicPage />} />
          <Route path="/content/:sectionKey/:topicSlug/:subtopicSlug" element={<TopicPage />} />
          <Route path="/content/:sectionKey/:topicSlug/:subtopicSlug/:pageSlug" element={<TopicPage />} />
          <Route path="/content/tree/:treeSection?/:treeTopic?/:treeSubtopic?/:treePage?" element={<NavigationPage />} />
          <Route path="/content/tree/*" element={<NavigationPage />} />
          <Route path="/learn/practice" element={<PracticePage />} />
          <Route path="/create-page" element={<RequireRole allow={['admin', 'editor']}><NewTopicPage /></RequireRole>} />
          <Route path="/drafts" element={<RequireRole allow={['admin', 'editor']}><DraftsPage /></RequireRole>} />

          <Route path="/build/compiler" element={<CompilerPage />} />
          <Route path="/build/tools" element={<ToolsPage />} />
          <Route path="/build/tools/jwt-tool" element={<JwtToolPage />} />
          <Route path="/build/tools/character-counter" element={<CharacterCounterPage />} />
          <Route path="/build/tools/string-utilities" element={<StringUtilitiesPage />} />
          <Route path="/build/tools/regex-match" element={<RegexMatchPage />} />
          <Route path="/build/tools/text-compare" element={<TextComparePage />} />
          <Route path="/build/tools/compare-online" element={<CompareOnlinePage />} />
          <Route path="/build/tools/cryptography" element={<CryptographyToolsPage />} />
          <Route path="/build/tools/url-encode-decode" element={<UrlEncodeDecodePage />} />
          <Route path="/build/tools/pom-formatter" element={<PomFormatterPage />} />
          <Route path="/build/tools/properties-yaml-converter" element={<PropertiesYamlConverterPage />} />
          <Route path="/build/tools/unix-timestamp-converter" element={<UnixTimestampConverterPage />} />
          <Route path="/build/tools/world-clock" element={<WorldClockPage />} />
          <Route path="/build/tools/html-xml-json" element={<HtmlXmlJsonToolPage />} />
          <Route path="/build/tools/http-status-codes" element={<HttpStatusCodesPage />} />
          <Route path="/build/tools/web-playground" element={<WebPlaygroundPage />} />
          <Route path="/build/tools/api-request-playground" element={<ApiRequestPlaygroundPage />} />
          <Route path="/build/tools/json-to-graphql" element={<JsonToGraphqlPage />} />
          <Route path="/build/tools/document-converter" element={<DocumentConverterPage />} />
          <Route path="/build/tools/document-compare" element={<DocumentComparePage />} />
          <Route path="/build/tools/compression" element={<CompressionToolPage />} />
          <Route path="/build/tools/java-decompiler" element={<JavaDecompilerPage />} />
          <Route path="/build/tools/java-json-converter" element={<JavaJsonConverterPage />} />
          <Route path="/build/tools/json-crack" element={<JsonCrackPage />} />
          <Route path="/build/tools/markdown-editor" element={<MarkdownEditorPage />} />
          <Route path="/build/tools/network" element={<NetworkToolsPage />} />
          <Route path="/build/tools/protocol-explorer" element={<ProtocolExplorerPage />} />
          <Route path="/build/tools/kafka-simulator" element={<KafkaSimulatorPage />} />
          <Route path="/build/tools/message-queue-simulator" element={<MessageQueueSimulatorPage />} />
          <Route path="/build/tools/saga-simulator" element={<SagaSimulatorPage />} />
          <Route path="/build/projects" element={<RequireRole allow={ANY_LOGGED_IN}><ProjectsPage /></RequireRole>} />

          <Route path="/store/profile" element={<RequireRole allow={ANY_LOGGED_IN}><ProfilePage /></RequireRole>} />
          <Route path="/store/resume" element={<RequireRole allow={ANY_LOGGED_IN}><ResumePage /></RequireRole>} />
          <Route path="/store/certificates" element={<RequireRole allow={ANY_LOGGED_IN}><CertificatesPage /></RequireRole>} />
          <Route path="/store/career" element={<RequireRole allow={ANY_LOGGED_IN}><CareerPage /></RequireRole>} />

          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/admin/users" element={<RequireRole allow={['admin']}><UsersPage /></RequireRole>} />
          <Route path="/preferences" element={<Preferences />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
