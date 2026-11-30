const root = document.documentElement;
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.querySelector('.theme-icon');
const menuToggle = document.getElementById('menu-toggle');
const navLinks = document.getElementById('nav-links');

function setTheme(theme) {
  root.dataset.theme = theme;
  localStorage.setItem('portfolio-theme', theme);
  if (themeIcon) themeIcon.textContent = theme === 'dark' ? '☼' : '☾';
  if (themeToggle) themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
}

setTheme(root.dataset.theme || 'dark');

themeToggle?.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
});

menuToggle?.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
});

navLinks?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuToggle?.setAttribute('aria-expanded', 'false');
  });
});

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

// Load public repositories from GitHub so new projects appear here automatically.
// GitHub's public API does not require an access token for public repositories.
async function loadGitHubProjects() {
  const grid = document.getElementById('repo-grid');
  const status = document.getElementById('repo-status');
  if (!grid || !status) return;

  try {
    const response = await fetch('https://api.github.com/users/Nmickymichael/repos?type=owner&sort=updated&per_page=100', {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!response.ok) throw new Error('GitHub returned ' + response.status);

    const repositories = await response.json();
    const projects = repositories
      .filter(repo => !repo.fork && !repo.archived && repo.name !== 'classtrack-student-attendance')
      .sort((a, b) => new Date(b.pushed_at || b.updated_at) - new Date(a.pushed_at || a.updated_at));

    grid.replaceChildren();
    if (!projects.length) {
      status.textContent = 'No additional public projects found yet. Visit GitHub to explore all repositories.';
      return;
    }

    projects.forEach(repo => {
      const card = document.createElement('article');
      card.className = 'repo-card';

      const title = document.createElement('h4');
      const titleLink = document.createElement('a');
      titleLink.href = repo.html_url;
      titleLink.target = '_blank';
      titleLink.rel = 'noopener noreferrer';
      titleLink.textContent = repo.name === 'mickey-moneymakingways-2025' ? 'Money Making 2026' : repo.name.replace(/[-_]/g, ' ');
      title.append(titleLink);

      const description = document.createElement('p');
      description.textContent = repo.name === 'mickey-moneymakingways-2025' ? 'A responsive, dark-mode-enabled guide showcasing 10 practical ways to make money online in 2026, with curated global platforms, useful resources and an interactive FAQ.' : (repo.description || 'A public project on GitHub. Explore the repository to learn more.');

      const meta = document.createElement('div');
      meta.className = 'repo-meta';
      if (repo.language) {
        const language = document.createElement('span');
        language.textContent = repo.language;
        meta.append(language);
      }
      const stars = document.createElement('span');
      stars.textContent = '★ ' + repo.stargazers_count;
      meta.append(stars);

      const links = document.createElement('div');
      links.className = 'repo-links';
      const source = document.createElement('a');
      source.href = repo.html_url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.textContent = 'Source code ↗';
      links.append(source);

      if (repo.homepage) {
        try {
          const liveUrl = new URL(repo.homepage);
          if (liveUrl.protocol === 'https:' || liveUrl.protocol === 'http:') {
            const live = document.createElement('a');
            live.href = liveUrl.href;
            live.target = '_blank';
            live.rel = 'noopener noreferrer';
            live.textContent = 'Live project ↗';
            links.append(live);
          }
        } catch (_) {
          // Ignore invalid homepage URLs from repository metadata.
        }
      }

      card.append(title, description, meta, links);
      grid.append(card);
    });

    status.textContent = 'Showing ' + projects.length + ' public repositories, sorted by recent activity.';
  } catch (error) {
    status.textContent = 'GitHub projects could not be loaded right now. You can still browse all repositories on GitHub.';
  }
}

loadGitHubProjects();


// Certifications gallery filters and accessible PDF viewer.
(() => {
  const grid = document.getElementById('certificate-grid');
  const filters = document.querySelectorAll('.certificate-filter');
  const count = document.getElementById('certificate-count');
  const dialog = document.getElementById('certificate-dialog');
  if (!grid) return;

  filters.forEach(button => {
    button.addEventListener('click', () => {
      const category = button.dataset.filter;
      filters.forEach(filter => {
        const active = filter === button;
        filter.classList.toggle('active', active);
        filter.setAttribute('aria-pressed', String(active));
      });
      let visible = 0;
      const cards = [...grid.querySelectorAll('.certificate-card')];
      cards.forEach(card => {
        const matches = category === 'all' || card.dataset.category.split(' ').includes(category);
        card.hidden = !matches;
        if (matches) visible++;
      });
      if (count) count.textContent = visible + (visible === 1 ? ' certificate' : ' certificates');
      const allBadge = document.querySelector('.certificate-filter[data-filter="all"] span');
      if (allBadge) allBadge.textContent = String(cards.length);
    });
  });

  document.querySelectorAll('[data-certificate-open]').forEach(button => {
    button.addEventListener('click', () => {
      if (dialog?.showModal) dialog.showModal();
    });
  });
  dialog?.querySelectorAll('[data-certificate-close]').forEach(button => {
    button.addEventListener('click', () => dialog.close());
  });
  dialog?.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();

/* Certificate uploader — local preview only; permanent public hosting needs a server-side storage integration. */
(() => {
 const form=document.getElementById('certificate-upload-form'), fileInput=document.getElementById('certificate-file');
 const fileName=document.getElementById('certificate-file-name'), status=document.getElementById('certificate-upload-status');
 const grid=document.getElementById('certificate-grid'), empty=document.getElementById('certificate-empty');
 const count=document.getElementById('certificate-count'), dialog=document.getElementById('certificate-dialog');
 const frame=document.getElementById('certificate-dialog-frame'), dialogTitle=document.getElementById('certificate-dialog-title');
 const dialogIssuer=document.getElementById('certificate-dialog-issuer'), download=document.getElementById('certificate-dialog-download');
 if(!form||!fileInput||!grid)return;
 let selectedFile=null; const urls=[];
 fileInput.addEventListener('change',()=>{
  selectedFile=fileInput.files?.[0]||null;
  if(fileName)fileName.textContent=selectedFile?selectedFile.name:'PDF files only · Maximum 15 MB';
  if(selectedFile&&(selectedFile.type!=='application/pdf'||selectedFile.size>15*1024*1024)){
   status.textContent='Please choose a PDF file smaller than 15 MB.';fileInput.value='';selectedFile=null;
   if(fileName)fileName.textContent='PDF files only · Maximum 15 MB';
  }
 });
 form.addEventListener('reset',()=>{selectedFile=null;if(fileName)fileName.textContent='PDF files only · Maximum 15 MB';});
 form.addEventListener('submit',event=>{
  event.preventDefault();
  const file=selectedFile,title=document.getElementById('certificate-title').value.trim();
  const issuer=document.getElementById('certificate-issuer').value.trim();
  const category=document.getElementById('certificate-category').value,dateValue=document.getElementById('certificate-date').value;
  if(!file||!title||!issuer){status.textContent='Choose a PDF and complete the title and issuer fields.';return;}
  const url=URL.createObjectURL(file);urls.push(url);
  const dateLabel=dateValue?new Date(dateValue+'T00:00:00').toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'}):'Date not specified';
  const card=document.createElement('article');card.className='certificate-card';card.dataset.category=category;
  const preview=document.createElement('button');preview.type='button';preview.className='certificate-preview';
  const brand=document.createElement('span');brand.className='certificate-brand';brand.textContent='PDF CERTIFICATE';
  const kicker=document.createElement('span');kicker.className='certificate-preview-kicker';kicker.textContent='CERTIFICATE OF COMPLETION';
  const name=document.createElement('span');name.className='certificate-preview-name';name.textContent='Michael Harrison Muthee Muriithi';
  const course=document.createElement('span');course.className='certificate-preview-course';course.textContent=title;
  const previewIssuer=document.createElement('span');previewIssuer.className='certificate-preview-description';previewIssuer.textContent=issuer;
  const previewDate=document.createElement('span');previewDate.className='certificate-preview-date';previewDate.textContent=dateLabel;
  preview.append(brand,kicker,name,course,previewIssuer,previewDate);
  const info=document.createElement('div');info.className='certificate-card-info';
  const topline=document.createElement('div');topline.className='certificate-card-topline';
  const type=document.createElement('span');type.className='certificate-type';type.textContent=category.replace('-',' ').toUpperCase();
  const earned=document.createElement('span');earned.className='certificate-earned';earned.textContent='✓ Added';topline.append(type,earned);
  const heading=document.createElement('h3');heading.textContent=title;
  const issuerText=document.createElement('p');issuerText.className='certificate-issuer';issuerText.textContent=issuer;
  const meta=document.createElement('div');meta.className='certificate-meta';
  const date=document.createElement('span');date.textContent=dateLabel;const kind=document.createElement('span');kind.textContent='PDF certificate';meta.append(date,kind);
  const actions=document.createElement('div');actions.className='certificate-actions';
  const view=document.createElement('button');view.type='button';view.className='text-link-button';view.textContent='View certificate ↗';
  const save=document.createElement('a');save.className='text-link-button';save.href=url;save.download=file.name;save.textContent='Download PDF ↓';
  const open=()=>{dialogTitle.textContent=title;dialogIssuer.textContent=issuer+' · '+dateLabel;frame.src=url+'#toolbar=1&navpanes=0';download.href=url;download.download=file.name;if(dialog?.showModal)dialog.showModal();};
  preview.addEventListener('click',open);view.addEventListener('click',open);actions.append(view,save);
  info.append(topline,heading,issuerText,meta,actions);card.append(preview,info);grid.append(card);
  if(empty)empty.hidden=true;
  const total=grid.querySelectorAll('.certificate-card').length;if(count)count.textContent=total+(total===1?' certificate':' certificates');
  status.textContent='Added to this browser session. It is not yet published for other visitors.';
  form.reset();
 });
 dialog?.addEventListener('close',()=>{if(frame)frame.src='about:blank';});
 window.addEventListener('beforeunload',()=>urls.forEach(URL.revokeObjectURL));
})();