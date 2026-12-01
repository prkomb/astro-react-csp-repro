import { useState } from 'react';

export default function SendForm() {
	const [sent, setSent] = useState('nothing yet');
	return (
		<form
			action={async (formData) => {
				setSent(String(formData.get('message')));
			}}
		>
			<input name="message" defaultValue="hello" />
			<button>Send</button>
			<p>
				Sent: <output id="sent">{sent}</output>
			</p>
		</form>
	);
}
