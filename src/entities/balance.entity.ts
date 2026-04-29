import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('balances')
export class Balance {
  @PrimaryColumn({ type: 'varchar' })
  employeeId!: string;

  @PrimaryColumn({ type: 'varchar' })
  locationId?: string;

  @Column({ type: 'integer' })
  balanceDays!: number;

  @UpdateDateColumn({ type: 'datetime' })
  updatedAt: Date | undefined;
}
