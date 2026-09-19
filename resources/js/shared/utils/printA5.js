/**
 * Print HTML content using NativePHP's System::print with A5 page size.
 * Falls back to window.open + window.print if the backend call fails.
 */
export async function printA5(html) {
    try {
        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content')
        const res = await fetch('/print-receipt', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-TOKEN': csrfToken,
            },
            body: JSON.stringify({ html }),
        })
        const data = await res.json()
        if (data.success) {
            // Backend handled the print dialog via Electron Native API
            return true
        }
    } catch {
        // Fall through to fallback
    }
    // Fallback: open HTML in a new window and print
    fallbackPrint(html)
    return false
}

function fallbackPrint(html) {
    const w = window.open('', '_blank', 'width=800,height=700')
    if (w) {
        w.document.write(html)
        w.document.close()
        w.onload = () => {
            w.focus()
            w.print()
        }
    }
}
