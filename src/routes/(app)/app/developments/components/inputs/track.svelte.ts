// Girdi demosu: bir girdinin değişim olaylarını izler (onValueChange={track.on})
export class Track<T = unknown> {
	before = $state<T | undefined>(undefined);
	initial = $state(true);
	count = $state(0);

	on = (data: { beforeValue: T; initial: boolean }) => {
		this.before = data.beforeValue;
		this.initial = data.initial;
		this.count++;
	};
}
