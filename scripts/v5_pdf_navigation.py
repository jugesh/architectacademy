"""Read Chromium's page destinations and verify the bookmarked PDF."""

import json
from pathlib import Path
import sys
from tempfile import NamedTemporaryFile

from pypdf import PdfReader, PdfWriter


def destination_pages(reader, targets):
    destinations = {name.lstrip('/'): entry for name, entry in reader.named_destinations.items()}
    pages = {}
    for target in targets:
        entry = destinations.get(target)
        page = reader.get_destination_page_number(entry) if entry is not None else None
        if page is None or page < 0:
            raise ValueError(f'PDF has no page destination for {target}')
        pages[target] = page + 1
    return pages


def internal_links(reader):
    targets = set()
    count = 0
    for page in reader.pages:
        for ref in page.get('/Annots', []):
            annotation = ref.get_object()
            if annotation.get('/Subtype') != '/Link':
                continue
            target = annotation.get('/Dest')
            action = annotation.get('/A', {})
            if target is None and action.get('/S') == '/GoTo':
                target = action.get('/D')
            if isinstance(target, str):
                targets.add(target.lstrip('/'))
                count += 1
    return targets, count


def finish(source, output, manifest):
    writer = PdfWriter(clone_from=source)
    expected = manifest['pages']
    outline = [(item['title'], item['page'] if 'page' in item else expected[item['target']])
               for item in manifest['bookmarks']]
    for title, page in outline:
        writer.add_outline_item(title, page - 1)

    with NamedTemporaryFile(dir=output.parent, suffix='.pdf', delete=False) as temp:
        pending = Path(temp.name)
    try:
        writer.write(pending)
        with pending.open('rb') as stream:
            reader = PdfReader(stream)
            actual = [(item.title, reader.get_destination_page_number(item) + 1) for item in reader.outline]
            if actual != outline:
                raise ValueError('The final PDF bookmark destinations differ from the printed contents.')
            if destination_pages(reader, expected) != expected:
                raise ValueError('Numbered references changed while adding bookmarks.')
            targets, links = internal_links(reader)
            missing = expected.keys() - targets
            if missing:
                raise ValueError('Missing internal PDF links: ' + ', '.join(sorted(missing)))
            destination_pages(reader, targets)
            for page in reader.pages:
                if abs(float(page.mediabox.width) - 595) > 1 or abs(float(page.mediabox.height) - 842) > 1:
                    raise ValueError('The book contains a page outside the A4 layout.')
            report = {'pages': len(reader.pages), 'bookmarks': len(outline), 'links': links}
        pending.replace(output)
        return report
    finally:
        pending.unlink(missing_ok=True)


if __name__ == '__main__':
    command, source, *paths = sys.argv[1:]
    data = json.load(sys.stdin)
    if command == 'pages':
        with Path(source).open('rb') as stream:
            result = destination_pages(PdfReader(stream), data)
    elif command == 'finish':
        result = finish(source, Path(paths[0]), data)
    else:
        raise ValueError(f'Unknown PDF command {command}')
    print(json.dumps(result))
